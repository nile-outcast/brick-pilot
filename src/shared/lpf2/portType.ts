/**
 * Port Type event parser for LPF2/WeDo 2.0 hub.
 * Port Type characteristic (00001527) notifies about connected devices.
 *
 * Event format:
 * - [port, 0x00] = device disconnected
 * - [port, 0x01, connectId, typeId, ...] = device connected
 *
 * Device types:
 * - 0x01 = motor
 * - 0x22 = tilt sensor
 * - 0x23 = motion sensor
 * - 0x24 = generic sensor
 */

import type { Nullable } from 'typescript-extended-types'

export type PortDeviceType = 'motor' | 'tilt' | 'motion' | 'generic' | 'unknown'

export interface PortEvent {
  port: number
  attached: boolean
  deviceType: Nullable<PortDeviceType>
}

const DEVICE_TYPES: Record<number, PortDeviceType> = {
  0x01: 'motor',
  0x22: 'tilt',
  0x23: 'motion',
  0x24: 'generic',
}

/** External ports 1-2 are user-accessible; internal ports 3-6 are ignored */
const EXTERNAL_PORTS = new Set([1, 2])

/**
 * Parse Port Type notification event.
 * Returns null if event is invalid or from internal port.
 */
export function parsePortTypeEvent(bytes: Uint8Array): Nullable<PortEvent> {
  if (bytes.length < 2) {
    return null
  }

  const port = bytes[0]

  if (!EXTERNAL_PORTS.has(port)) {
    return null
  }

  const attached = bytes[1] === 0x01

  if (!attached) {
    return { port, attached: false, deviceType: null }
  }

  if (bytes.length < 4) {
    return null
  }

  return {
    port,
    attached: true,
    deviceType: DEVICE_TYPES[bytes[3]] ?? 'unknown',
  }
}
