import type { Nullable } from 'typescript-extended-types'
import { isNullish } from 'typescript-extended-types'

import { useSettingsStore } from '@/entities/settings'
import { getWedoClient } from '@/shared/ble/WedoBleClient'

import type { MotorTransport } from './MotorService'
import { MotorService } from './MotorService'
import type { MotorControlMode } from './motorStore'
import { setMotorControlMode } from './motorStore'

let service: Nullable<MotorService> = null

/**
 * Get (lazily create) the MotorService singleton bound to the BLE client.
 */
export function getMotorService(): MotorService {
  if (isNullish(service)) {
    const client = getWedoClient()

    const transport: MotorTransport = {
      isReady: () => client.isReady(),
      send: power => {
        const settings = useSettingsStore.getState()

        return client.sendMotorCommand(power, {
          writeType: settings.writeType,
          port: settings.motorPort,
        })
      },
    }

    service = new MotorService(transport)
  }

  return service
}

/**
 * Motor control actions for the UI layer.
 */
export const motorActions = {
  /**
   * Start the control loop (call on mount).
   */
  start(): void {
    getMotorService().start()
  },

  /**
   * Stop timers and listeners (call on unmount).
   */
  dispose(): void {
    getMotorService().dispose()
  },

  /**
   * Update slider power (0-100).
   */
  setPower(power: number): void {
    getMotorService().setPower(power)
  },

  /**
   * Start moving forward (press and hold).
   */
  startForward(): void {
    getMotorService().startForward()
  },

  /**
   * Start moving backward (press and hold).
   */
  startBackward(): void {
    getMotorService().startBackward()
  },

  /**
   * Stop the motor immediately.
   */
  stop(): void {
    getMotorService().stop()
  },

  /**
   * Drive the motor from the joystick (-100..100, sign is direction).
   */
  drive(signedPower: number): void {
    getMotorService().drive(signedPower)
  },

  /**
   * Switch between button and joystick control; stops the motor first.
   */
  setControlMode(mode: MotorControlMode): void {
    getMotorService().stop()
    setMotorControlMode(mode)
  },
}
