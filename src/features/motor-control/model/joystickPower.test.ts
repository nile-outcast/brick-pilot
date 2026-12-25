import {
  JOYSTICK_DEAD_ZONE,
  MAX_POWER,
  MIN_POWER,
  POWER_STEP,
} from '@/shared/config/constants'

import { getJoystickPower } from './joystickPower'

describe('getJoystickPower', () => {
  it('returns zero inside the dead zone', () => {
    const edge = JOYSTICK_DEAD_ZONE / MAX_POWER

    expect(getJoystickPower(0)).toBe(0)
    expect(getJoystickPower(edge)).toBe(0)
    expect(getJoystickPower(-edge)).toBe(0)
    expect(getJoystickPower(edge / 2)).toBe(0)
    expect(getJoystickPower(-edge / 2)).toBe(0)
  })

  it('returns the minimal power right outside the dead zone', () => {
    const edge = JOYSTICK_DEAD_ZONE / MAX_POWER

    expect(getJoystickPower(edge + 0.01)).toBe(MIN_POWER)
    expect(getJoystickPower(-edge - 0.01)).toBe(-MIN_POWER)
  })

  it('never returns less than MIN_POWER outside the dead zone', () => {
    const edge = JOYSTICK_DEAD_ZONE / MAX_POWER
    const samples = [0.01, 0.02, 0.05, 0.1, 0.2, 0.35, 0.5, 0.63, 0.77, 0.91, 1]

    samples.forEach(offset => {
      expect(Math.abs(getJoystickPower(edge + offset))).toBeGreaterThanOrEqual(
        MIN_POWER,
      )
      expect(Math.abs(getJoystickPower(-edge - offset))).toBeGreaterThanOrEqual(
        MIN_POWER,
      )
    })
  })

  it('keeps the sign of the offset', () => {
    expect(getJoystickPower(0.5)).toBeGreaterThan(0)
    expect(getJoystickPower(-0.5)).toBeLessThan(0)
  })

  it('scales the offset to full power', () => {
    expect(getJoystickPower(1)).toBe(MAX_POWER)
    expect(getJoystickPower(-1)).toBe(-MAX_POWER)
  })

  it('scales the offset to maxPower', () => {
    expect(getJoystickPower(1, MIN_POWER, 60)).toBe(60)
    expect(getJoystickPower(-1, MIN_POWER, 60)).toBe(-60)
    expect(getJoystickPower(2, MIN_POWER, 60)).toBe(60)
  })

  it('scales the offset from minPower', () => {
    const edge = JOYSTICK_DEAD_ZONE / MAX_POWER

    expect(getJoystickPower(1, 30, 60)).toBe(60)
    expect(getJoystickPower(-1, 30, 60)).toBe(-60)
    expect(getJoystickPower(edge + 0.01, 30, 60)).toBe(30)
    expect(getJoystickPower(-edge - 0.01, 30, 60)).toBe(-30)
    expect(getJoystickPower(0.5, 30, 60)).toBeGreaterThanOrEqual(30)
  })

  it('rounds power to POWER_STEP', () => {
    const samples = [0.2, 0.35, 0.5, 0.63, 0.77, 0.91]

    samples.forEach(offset => {
      expect(getJoystickPower(offset) % POWER_STEP).toBe(0)
      expect(Math.abs(getJoystickPower(-offset)) % POWER_STEP).toBe(0)
    })
  })

  it('rounds power to the configured powerStep', () => {
    const samples = [0.2, 0.35, 0.5, 0.63, 0.77, 0.91]

    samples.forEach(offset => {
      expect(getJoystickPower(offset, MIN_POWER, MAX_POWER, 10) % 10).toBe(0)
      expect(
        Math.abs(getJoystickPower(-offset, MIN_POWER, MAX_POWER, 10)) % 10,
      ).toBe(0)
    })
  })

  it('clamps offsets beyond the range', () => {
    expect(getJoystickPower(2)).toBe(MAX_POWER)
    expect(getJoystickPower(-2)).toBe(-MAX_POWER)
  })

  it('returns zero for non-finite values', () => {
    expect(getJoystickPower(Number.NaN)).toBe(0)
    expect(getJoystickPower(Number.POSITIVE_INFINITY)).toBe(0)
  })
})
