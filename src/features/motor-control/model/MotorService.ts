import type { AppStateStatus } from 'react-native'
import { AppState } from 'react-native'
import type { Nullable } from 'typescript-extended-types'
import { isDefined } from 'typescript-extended-types'

import { useHubStore } from '@/shared/ble/hubStore'
import {
  HEARTBEAT_INTERVAL,
  MAX_POWER,
  MIN_POWER,
  TICK_INTERVAL,
} from '@/shared/config/constants'

import type { MotorDirection } from './MotorController'
import { MotorController } from './MotorController'
import { setMotorDirection, setMotorPower, useMotorStore } from './motorStore'

/**
 * Transport used by MotorService to send power to the hub.
 * WedoBleClient implements it; tests can pass a fake.
 */
export interface MotorTransport {
  isReady(): boolean
  send(power: number): Promise<boolean>
}

/** Maximum attempts to deliver a single command */
const MAX_SEND_ATTEMPTS = 3

/** Clamp a user-facing power value into MIN_POWER..MAX_POWER */
const clampPower = (power: number): number =>
  Math.max(MIN_POWER, Math.min(MAX_POWER, Math.round(power)))

/**
 * MotorService - imperative control loop outside React.
 *
 * Owns MotorController, the 50ms tick / 250ms heartbeat timers, AppState
 * subscription and the latest-wins send queue. Writes direction and power
 * into motorStore, so the UI re-renders only when visible state changes.
 */
export class MotorService {
  private controller = new MotorController()
  private transport: MotorTransport
  private now: () => number

  private tickInterval: Nullable<ReturnType<typeof setInterval>> = null
  private heartbeatInterval: Nullable<ReturnType<typeof setInterval>> = null
  private unsubscribeHub: Nullable<() => void> = null
  private appStateSubscription: Nullable<
    ReturnType<typeof AppState.addEventListener>
  > = null

  /** Latest power to send; intermediate ramp steps collapse into it. */
  private pending: Nullable<number> = null
  private sending = false
  private started = false

  constructor(transport: MotorTransport, now: () => number = () => Date.now()) {
    this.transport = transport
    this.now = now
  }

  /**
   * Start control loop and listeners. Idempotent.
   */
  start(): void {
    if (this.started) {
      return
    }

    this.started = true

    this.tickInterval = setInterval(() => this.onTick(), TICK_INTERVAL)
    this.heartbeatInterval = setInterval(
      () => this.onHeartbeat(),
      HEARTBEAT_INTERVAL,
    )

    // Reset motor when hub connection is lost
    this.unsubscribeHub = useHubStore.subscribe((state, prev) => {
      if (prev.status === 'ready' && state.status !== 'ready') {
        this.reset()
      }
    })

    this.appStateSubscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState !== 'active') {
          this.stop()
        }
      },
    )
  }

  /**
   * Stop timers and listeners. Idempotent.
   */
  dispose(): void {
    this.stop()
    this.started = false

    if (isDefined(this.tickInterval)) {
      clearInterval(this.tickInterval)
      this.tickInterval = null
    }

    if (isDefined(this.heartbeatInterval)) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }

    if (isDefined(this.unsubscribeHub)) {
      this.unsubscribeHub()
      this.unsubscribeHub = null
    }

    if (isDefined(this.appStateSubscription)) {
      this.appStateSubscription.remove()
      this.appStateSubscription = null
    }
  }

  /**
   * Update slider power; applies immediately when motor is running.
   * The value is clamped to MIN_POWER..MAX_POWER.
   */
  setPower(power: number): void {
    const clamped = clampPower(power)
    setMotorPower(clamped)

    const direction = useMotorStore.getState().direction

    if (direction !== 'stopped') {
      this.controller.setDirection(direction, clamped, this.now())
    }
  }

  /**
   * Start moving forward (press and hold).
   */
  startForward(): void {
    this.startDirection('forward')
  }

  /**
   * Start moving backward (press and hold).
   */
  startBackward(): void {
    this.startDirection('backward')
  }

  /**
   * Stop the motor immediately.
   */
  stop(): void {
    this.controller.setDirection('stopped', 0, this.now())
    setMotorDirection('stopped')
    this.enqueue(0)
  }

  /**
   * Drive the motor from the joystick: signed power sets both direction and power.
   * A non-zero magnitude is raised to at least MIN_POWER, so the motor never
   * receives a value it cannot move at. Zero keeps the current direction and
   * ramps power down to zero, so crossing the joystick center still triggers
   * the reverse pause.
   */
  drive(signedPower: number): void {
    if (!this.transport.isReady()) {
      return
    }

    const now = this.now()
    const clamped = Math.max(
      -MAX_POWER,
      Math.min(MAX_POWER, Math.round(signedPower)),
    )

    if (clamped === 0) {
      const direction = useMotorStore.getState().direction

      if (direction === 'stopped') {
        return
      }

      this.controller.setDirection(direction, 0, now)

      return
    }

    const power = Math.max(MIN_POWER, Math.abs(clamped))
    const direction: MotorDirection = clamped > 0 ? 'forward' : 'backward'
    this.controller.setDirection(direction, power, now)
    setMotorDirection(direction)
  }

  private startDirection(direction: MotorDirection): void {
    if (!this.transport.isReady()) {
      return
    }

    const power = clampPower(useMotorStore.getState().power)
    this.controller.setDirection(direction, power, this.now())
    setMotorDirection(direction)
  }

  /**
   * One control loop iteration: ramp and send when something changed.
   */
  private onTick(): void {
    if (!this.transport.isReady()) {
      return
    }

    const cmd = this.controller.tick(this.now())

    if (isDefined(cmd)) {
      this.enqueue(cmd)
    }
  }

  /**
   * Repeat current power while the motor is running (keep-alive).
   */
  private onHeartbeat(): void {
    if (!this.transport.isReady()) {
      return
    }

    const now = this.now()

    if (this.controller.isRunning() && !this.controller.isReversePaused(now)) {
      this.enqueue(this.controller.getSignedPower())
    }
  }

  /**
   * Queue a command. Latest wins: pending ramp steps are collapsed.
   */
  private enqueue(power: number): void {
    this.pending = power
    this.flush()
  }

  /**
   * Send queued commands one by one, picking up newer values after each await.
   * A failed write (e.g. a lost stop command) is retried a bounded number of times.
   */
  private async flush(): Promise<void> {
    if (this.sending) {
      return
    }

    this.sending = true

    try {
      while (isDefined(this.pending)) {
        const power = this.pending
        this.pending = null

        let attempts = 0
        let sent = false

        while (!sent && attempts < MAX_SEND_ATTEMPTS) {
          attempts += 1
          sent = await this.sendOnce(power)
        }

        if (sent) {
          this.controller.markSent(power)
        }
      }
    } finally {
      this.sending = false
    }
  }

  /**
   * Single send attempt; a rejection is treated as a failed write.
   */
  private async sendOnce(power: number): Promise<boolean> {
    try {
      return await this.transport.send(power)
    } catch (e) {
      console.warn('[MotorService] Send failed:', e)

      return false
    }
  }

  /**
   * Reset controller, queue and UI state (hub lost).
   */
  private reset(): void {
    this.controller.reset()
    this.pending = null
    setMotorDirection('stopped')
  }
}
