import type { Maybe } from 'typescript-extended-types'

/**
 * Hub connection status shown in the UI.
 */
export type HubStatus =
  | 'idle'
  | 'bluetooth_off'
  | 'permission_denied'
  | 'scanning'
  | 'connecting'
  | 'ready'
  | 'error'

/**
 * Discovered hub device.
 */
export interface HubDevice {
  id: string
  name?: Maybe<string>
  rssi?: Maybe<number>
}

/**
 * Motor port information.
 */
export interface MotorPort {
  port: number
  deviceType: string
}
