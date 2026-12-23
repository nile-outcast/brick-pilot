import type { Maybe, Nullable } from 'typescript-extended-types'

/**
 * BLE transport status. Domain-independent: hub-connection maps it to HubStatus.
 */
export type BleStatus =
  | 'idle'
  | 'bluetooth_off'
  | 'scanning'
  | 'connecting'
  | 'ready'
  | 'error'

/**
 * Discovered BLE device.
 */
export interface BleDevice {
  id: string
  name?: Maybe<string>
  rssi?: Maybe<number>
}

/**
 * Characteristic write mode supported by the transport.
 */
export const BLE_WRITE_TYPES = ['withResponse', 'withoutResponse'] as const
export type BleWriteType = (typeof BLE_WRITE_TYPES)[number]

/**
 * Device filtering mode used while scanning.
 */
export const BLE_SCAN_FILTERS = ['hubName', 'all'] as const
export type BleScanFilter = (typeof BLE_SCAN_FILTERS)[number]

/**
 * Transport snapshot emitted on every state change.
 */
export interface BleState {
  status: BleStatus
  devices: Array<BleDevice>
  motorPorts: Array<number>
  batteryLevel: Nullable<number>
}

/**
 * Transport state listener.
 */
export type BleListener = (state: BleState) => void

/**
 * Scan options.
 */
export interface BleScanOptions {
  filter: BleScanFilter
}

/**
 * Motor command write options.
 */
export interface BleSendOptions {
  writeType: BleWriteType
  port: Nullable<number>
}
