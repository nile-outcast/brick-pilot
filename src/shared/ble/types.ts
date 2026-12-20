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
  name?: string | null;
  rssi?: number | null;
}

/**
 * Motor port information.
 */
export interface MotorPort {
  port: number;
  deviceType: string;
}