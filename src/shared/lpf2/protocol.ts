import { Buffer } from 'buffer';
import type { Maybe, Nullable } from 'typescript-extended-types';
import { isNullish } from 'typescript-extended-types';

/**
 * LPF2 (LEGO WeDo 2.0) BLE protocol constants and utilities.
 * Protocol reference: LEGO LPF2 / WeDo 2.0 BLE GATT services.
 */

/** I/O Service UUID */
export const WEDO_SERVICE = '00004f0e-1212-efde-1523-785feabcd123';

/** Output Command characteristic (write) */
export const CHAR_OUTPUT_COMMAND = '00001565-1212-efde-1523-785feabcd123';

/** Sensor Value characteristic (read + notify) */
export const CHAR_SENSOR_VALUE = '00001560-1212-efde-1523-785feabcd123';

/** Controller Service UUID */
export const CONTROLLER_SERVICE = '00001523-1212-efde-1523-785feabcd123';

/** Port Type characteristic (notify-only) */
export const CHAR_PORT_TYPE = '00001527-1212-efde-1523-785feabcd123';

/** Button characteristic */
export const CHAR_BUTTON = '00001526-1212-efde-1523-785feabcd123';

/** Standard GATT Battery Service UUID */
export const BATTERY_SERVICE = '0000180f-0000-1000-8000-00805f9b34fb';

/** Standard GATT Battery Level characteristic UUID (uint8 percent) */
export const CHAR_BATTERY_LEVEL = '00002a19-0000-1000-8000-00805f9b34fb';

/** Default motor port */
export const MOTOR_PORT = 0x01;

/**
 * Clamp power value to valid range [-100, 100] and round to integer.
 */
export const clampPower = (power: number): number =>
  Math.max(-100, Math.min(100, Math.round(power)));

/**
 * Build motor command packet: [port, 0x01, 0x01, power].
 * Power is signed int8: -100..100, where -100 = full reverse, 0 = stop, 100 = full forward.
 */
export const buildMotorCommand = (
  power: number,
  port = MOTOR_PORT,
): Uint8Array => {
  const p = clampPower(power);

  // eslint-disable-next-line no-bitwise
  return Uint8Array.from([port & 0xff, 0x01, 0x01, p & 0xff]);
};

/**
 * Convert Uint8Array to base64 string for BLE write.
 */
export const toBase64 = (bytes: Uint8Array): string =>
  Buffer.from(bytes).toString('base64');

/**
 * Convert base64 string to Uint8Array.
 */
export const fromBase64 = (base64: string): Uint8Array =>
  Uint8Array.from(Buffer.from(base64, 'base64'));

/**
 * Parse Battery Level characteristic value (uint8 percent).
 * Returns null when the payload is empty.
 */
export const parseBatteryLevel = (base64: string): Nullable<number> => {
  if (!base64) {
    return null;
  }

  const bytes = fromBase64(base64);
  const value = bytes[0];

  if (isNullish(value)) {
    return null;
  }

  return Math.max(0, Math.min(100, value));
};

/**
 * Check if device name matches known LPF2/WeDo hub patterns.
 * Hub may rename itself after first connection (e.g., "u0001").
 */
export const isLikelyHubName = (name?: Maybe<string>): boolean => {
  if (!name) {
    return false;
  }

  const n = name.trim().toLowerCase();

  return n.includes('lpf2') || n.includes('wedo') || n === 'u0001';
};
