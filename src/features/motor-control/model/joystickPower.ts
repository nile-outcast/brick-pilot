import {
  JOYSTICK_DEAD_ZONE,
  MAX_POWER,
  MIN_POWER,
  POWER_STEP,
} from '@/shared/config/constants'

const DEAD_ZONE_RATIO = JOYSTICK_DEAD_ZONE / MAX_POWER

/**
 * Convert a normalized joystick offset (-1..1) into signed motor power
 * (-maxPower..maxPower). Values inside the dead zone produce 0; outside of it
 * the power starts at minPower, scales linearly up to maxPower and is rounded
 * to POWER_STEP.
 */
export function getJoystickPower(
  offset: number,
  minPower: number = MIN_POWER,
  maxPower: number = MAX_POWER,
): number {
  if (!Number.isFinite(offset)) {
    return 0
  }

  const clamped = Math.max(-1, Math.min(1, offset))
  const magnitude = Math.abs(clamped)

  if (magnitude <= DEAD_ZONE_RATIO) {
    return 0
  }

  const ratio = (magnitude - DEAD_ZONE_RATIO) / (1 - DEAD_ZONE_RATIO)
  const scaled = minPower + ratio * (maxPower - minPower)
  const stepped = Math.max(
    minPower,
    Math.round(scaled / POWER_STEP) * POWER_STEP,
  )
  const power = Math.min(maxPower, stepped)

  return clamped < 0 ? -power : power
}
