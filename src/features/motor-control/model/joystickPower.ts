import {
  JOYSTICK_DEAD_ZONE,
  MAX_POWER,
  MIN_POWER,
  POWER_STEP,
} from '@/shared/config/constants'

const DEAD_ZONE_RATIO = JOYSTICK_DEAD_ZONE / MAX_POWER

/**
 * Convert a normalized joystick offset (-1..1) into signed motor power
 * (-MAX_POWER..MAX_POWER). Values inside the dead zone produce 0; outside of it
 * the power starts at MIN_POWER, scales linearly up to MAX_POWER and is rounded
 * to POWER_STEP.
 */
export function getJoystickPower(offset: number): number {
  if (!Number.isFinite(offset)) {
    return 0
  }

  const clamped = Math.max(-1, Math.min(1, offset))
  const magnitude = Math.abs(clamped)

  if (magnitude <= DEAD_ZONE_RATIO) {
    return 0
  }

  const ratio = (magnitude - DEAD_ZONE_RATIO) / (1 - DEAD_ZONE_RATIO)
  const scaled = MIN_POWER + ratio * (MAX_POWER - MIN_POWER)
  const stepped = Math.max(
    MIN_POWER,
    Math.round(scaled / POWER_STEP) * POWER_STEP,
  )
  const power = Math.min(MAX_POWER, stepped)

  return clamped < 0 ? -power : power
}
