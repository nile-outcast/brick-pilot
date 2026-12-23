import type { Nullable } from 'typescript-extended-types'

import { DEFAULT_SETTINGS } from '@/entities/settings'
import { TICK_INTERVAL } from '@/shared/config/constants'

/**
 * Motor control direction.
 */
export type MotorDirection = 'forward' | 'backward' | 'stopped'

/**
 * Tunable motor controller parameters.
 */
export interface MotorControllerConfig {
  /** Ramp step size (power increment per tick) */
  rampStep: number
  /** Reverse pause duration in milliseconds */
  reversePause: number
}

/**
 * Motor control state.
 */
export interface MotorState {
  direction: MotorDirection
  targetPower: number
  currentPower: number
  reverseUntil: number
  lastSentPower: number
}

/**
 * Pure motor controller logic without React/BLE dependencies.
 * Handles throttling, ramping, reverse pause, and state management.
 * All methods take an explicit `now` timestamp (ms) for deterministic testing.
 */
export class MotorController {
  private direction: MotorDirection = 'stopped'
  private targetPower = 0
  private currentPower = 0
  private reverseUntil = 0
  private lastSentPower = 0
  private lastTickTime = 0
  private config: MotorControllerConfig

  constructor(config: MotorControllerConfig = DEFAULT_SETTINGS) {
    this.config = config
  }

  /**
   * Apply new tunables (ramp step, reverse pause).
   */
  configure(config: MotorControllerConfig): void {
    this.config = config
  }

  /**
   * Get current state snapshot.
   */
  getState(): MotorState {
    return {
      direction: this.direction,
      targetPower: this.targetPower,
      currentPower: this.currentPower,
      reverseUntil: this.reverseUntil,
      lastSentPower: this.lastSentPower,
    }
  }

  /**
   * Set motor direction and power.
   * If direction changes while motor is running, triggers a reverse pause.
   */
  setDirection(direction: MotorDirection, power: number, now: number): void {
    if (direction === 'stopped') {
      this.direction = 'stopped'
      this.targetPower = 0
      this.currentPower = 0
      this.reverseUntil = 0

      return
    }

    const clamped = Math.max(0, Math.min(100, Math.round(power)))
    const isReverse =
      this.direction !== 'stopped' && this.direction !== direction

    if (isReverse) {
      // Stop first, wait for reverse pause, then ramp up in new direction
      this.reverseUntil = now + this.config.reversePause
      this.currentPower = 0
    }

    this.direction = direction
    this.targetPower = clamped
  }

  /**
   * Process one tick of the control loop.
   * Returns signed power to send, or null if no command should be sent.
   */
  tick(now: number): Nullable<number> {
    // Reverse pause: send a single stop command and wait
    if (now < this.reverseUntil) {
      if (this.lastSentPower !== 0) {
        this.lastSentPower = 0

        return 0
      }

      return null
    }

    // Throttle: max 20 commands per second
    if (now - this.lastTickTime < TICK_INTERVAL) {
      return null
    }

    // Ramp current power toward target
    if (this.currentPower < this.targetPower) {
      this.currentPower = Math.min(
        this.targetPower,
        this.currentPower + this.config.rampStep,
      )
    } else if (this.currentPower > this.targetPower) {
      this.currentPower = Math.max(
        this.targetPower,
        this.currentPower - this.config.rampStep,
      )
    }

    const signed = this.getSignedPower()

    // Nothing changed — no need to send
    if (signed === this.lastSentPower) {
      return null
    }

    this.lastTickTime = now
    this.lastSentPower = signed

    return signed
  }

  /**
   * Get current signed power based on direction.
   */
  getSignedPower(): number {
    return this.direction === 'backward'
      ? -this.currentPower
      : this.currentPower
  }

  /**
   * Mark a power value as sent (e.g., when sending stop immediately).
   */
  markSent(power: number): void {
    this.lastSentPower = power
  }

  /**
   * Check if motor should be considered running (commanding non-zero power).
   */
  isRunning(): boolean {
    return this.direction !== 'stopped' && this.targetPower > 0
  }

  /**
   * Check if reverse pause is currently active.
   */
  isReversePaused(now: number): boolean {
    return now < this.reverseUntil
  }

  /**
   * Reset controller to initial state.
   */
  reset(): void {
    this.direction = 'stopped'
    this.targetPower = 0
    this.currentPower = 0
    this.reverseUntil = 0
    this.lastSentPower = 0
    this.lastTickTime = 0
  }
}
