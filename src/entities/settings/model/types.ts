import type { Nullable } from 'typescript-extended-types'

import type { BleScanFilter, BleWriteType } from '@/shared/ble/types'

/**
 * User-adjustable app settings.
 */
export interface Settings {
  /** Motor port to drive; null means auto-detect from Port Type events */
  motorPort: Nullable<number>
  /** Default power applied on button press */
  defaultPower: number
  /** Lower power limit: the motor cannot be driven slower than this */
  minPower: number
  /** Upper power limit for slider, buttons and joystick */
  maxPower: number
  /** Power quantization step for slider and joystick */
  powerStep: number
  /** Ramp step size (power increment per tick) */
  rampStep: number
  /** Reverse pause duration in milliseconds */
  reversePause: number
  /** Heartbeat interval in milliseconds */
  heartbeatInterval: number
  /** BLE characteristic write mode */
  writeType: BleWriteType
  /** Device filter used while scanning */
  scanFilter: BleScanFilter
}
