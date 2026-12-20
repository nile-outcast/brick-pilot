import type { Maybe } from 'typescript-extended-types';

/**
 * BLE connection status for the hub.
 */
export type HubStatus =
  | 'idle'
  | 'bluetooth_off'
  | 'permission_denied'
  | 'scanning'
  | 'connecting'
  | 'ready'
  | 'error';

/**
 * Discovered BLE device.
 */
export interface HubDevice {
  id: string;
  name?: Maybe<string>;
  rssi?: Maybe<number>;
}

/**
 * Motor port information.
 */
export interface MotorPort {
  port: number;
  deviceType: string;
}
