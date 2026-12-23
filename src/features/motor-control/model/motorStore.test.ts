import { DEFAULT_SETTINGS } from '@/entities/settings'

import {
  setMotorControlMode,
  setMotorDirection,
  setMotorPower,
  useMotorStore,
} from './motorStore'

describe('motorStore', () => {
  beforeEach(() => {
    useMotorStore.setState({
      power: DEFAULT_SETTINGS.defaultPower,
      direction: 'stopped',
      controlMode: 'buttons',
    })
  })

  it('starts with default power, stopped direction and buttons mode', () => {
    expect(useMotorStore.getState()).toEqual({
      power: DEFAULT_SETTINGS.defaultPower,
      direction: 'stopped',
      controlMode: 'buttons',
    })
  })

  describe('setMotorPower', () => {
    it('updates power', () => {
      setMotorPower(40)
      expect(useMotorStore.getState().power).toBe(40)
    })

    it('keeps the same state object when power did not change', () => {
      const before = useMotorStore.getState()

      setMotorPower(DEFAULT_SETTINGS.defaultPower)
      expect(useMotorStore.getState()).toBe(before)
    })
  })

  describe('setMotorDirection', () => {
    it('updates direction', () => {
      setMotorDirection('forward')
      expect(useMotorStore.getState().direction).toBe('forward')
    })

    it('keeps the same state object when direction did not change', () => {
      setMotorDirection('forward')
      const before = useMotorStore.getState()

      setMotorDirection('forward')
      expect(useMotorStore.getState()).toBe(before)
    })
  })

  describe('setMotorControlMode', () => {
    it('updates control mode', () => {
      setMotorControlMode('joystick')
      expect(useMotorStore.getState().controlMode).toBe('joystick')
    })

    it('keeps the same state object when control mode did not change', () => {
      setMotorControlMode('joystick')
      const before = useMotorStore.getState()

      setMotorControlMode('joystick')
      expect(useMotorStore.getState()).toBe(before)
    })
  })
})
