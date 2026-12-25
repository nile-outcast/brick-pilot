import { MAX_POWER, MIN_POWER } from '@/shared/config/constants'

import { DEFAULT_SETTINGS } from './defaults'
import {
  resetSettings,
  setSettingsDefaultPower,
  setSettingsHeartbeatInterval,
  setSettingsMaxPower,
  setSettingsMinPower,
  setSettingsMotorPort,
  setSettingsPowerStep,
  setSettingsRampStep,
  setSettingsReversePause,
  setSettingsScanFilter,
  setSettingsWriteType,
  useSettingsStore,
} from './settingsStore'

describe('settingsStore', () => {
  beforeEach(() => {
    resetSettings()
  })

  it('starts with default settings', () => {
    expect(useSettingsStore.getState()).toEqual(DEFAULT_SETTINGS)
  })

  describe('setSettingsMotorPort', () => {
    it('updates the port', () => {
      setSettingsMotorPort(2)
      expect(useSettingsStore.getState().motorPort).toBe(2)
    })

    it('clears the port with null', () => {
      setSettingsMotorPort(2)
      setSettingsMotorPort(null)
      expect(useSettingsStore.getState().motorPort).toBeNull()
    })

    it('keeps the same state object when the port did not change', () => {
      setSettingsMotorPort(null)
      const before = useSettingsStore.getState()

      setSettingsMotorPort(null)
      expect(useSettingsStore.getState()).toBe(before)
    })
  })

  describe('setSettingsDefaultPower', () => {
    it('updates the default power', () => {
      setSettingsDefaultPower(60)
      expect(useSettingsStore.getState().defaultPower).toBe(60)
    })

    it('clamps the value to MIN_POWER..maxPower', () => {
      setSettingsDefaultPower(1)
      expect(useSettingsStore.getState().defaultPower).toBe(MIN_POWER)

      setSettingsDefaultPower(MAX_POWER + 50)
      expect(useSettingsStore.getState().defaultPower).toBe(MAX_POWER)
    })

    it('respects a lowered maxPower', () => {
      setSettingsMaxPower(50)
      setSettingsDefaultPower(80)
      expect(useSettingsStore.getState().defaultPower).toBe(50)
    })

    it('respects a raised minPower', () => {
      setSettingsMinPower(40)
      setSettingsDefaultPower(20)
      expect(useSettingsStore.getState().defaultPower).toBe(40)
    })
  })

  describe('setSettingsMinPower', () => {
    it('updates the minimum power', () => {
      setSettingsMinPower(30)
      expect(useSettingsStore.getState().minPower).toBe(30)
    })

    it('clamps minPower into 0..maxPower', () => {
      setSettingsMaxPower(60)
      setSettingsMinPower(-10)
      expect(useSettingsStore.getState().minPower).toBe(0)

      setSettingsMinPower(MAX_POWER + 50)
      expect(useSettingsStore.getState().minPower).toBe(60)
    })

    it('allows zero as minPower', () => {
      setSettingsMinPower(0)
      expect(useSettingsStore.getState().minPower).toBe(0)
    })

    it('raises defaultPower when minPower exceeds it', () => {
      setSettingsMinPower(90)
      expect(useSettingsStore.getState().defaultPower).toBe(90)
    })

    it('keeps defaultPower when minPower stays below it', () => {
      setSettingsMinPower(30)
      expect(useSettingsStore.getState().defaultPower).toBe(80)
    })

    it('keeps the same state object when nothing changed', () => {
      const before = useSettingsStore.getState()

      setSettingsMinPower(MIN_POWER)
      expect(useSettingsStore.getState()).toBe(before)
    })
  })

  describe('setSettingsMaxPower', () => {
    it('clamps maxPower into minPower..MAX_POWER', () => {
      setSettingsMaxPower(0)
      expect(useSettingsStore.getState().maxPower).toBe(MIN_POWER)

      setSettingsMaxPower(MAX_POWER + 50)
      expect(useSettingsStore.getState().maxPower).toBe(MAX_POWER)
    })

    it('allows maxPower below MIN_POWER when minPower is lowered', () => {
      setSettingsMinPower(0)
      setSettingsMaxPower(10)

      expect(useSettingsStore.getState().maxPower).toBe(10)
      expect(useSettingsStore.getState().defaultPower).toBe(10)
    })

    it('lowers defaultPower when maxPower drops below it', () => {
      setSettingsMaxPower(60)
      expect(useSettingsStore.getState().defaultPower).toBe(60)
    })

    it('never drops below minPower', () => {
      setSettingsMinPower(50)
      setSettingsMaxPower(30)
      expect(useSettingsStore.getState().maxPower).toBe(50)
    })

    it('keeps defaultPower when maxPower is raised', () => {
      setSettingsMaxPower(40)
      setSettingsMaxPower(100)
      expect(useSettingsStore.getState().defaultPower).toBe(40)
    })
  })

  describe('setSettingsPowerStep', () => {
    it('updates the power step', () => {
      setSettingsPowerStep(10)
      expect(useSettingsStore.getState().powerStep).toBe(10)
    })

    it('clamps the value into 1..MAX_POWER', () => {
      setSettingsPowerStep(0)
      expect(useSettingsStore.getState().powerStep).toBe(1)

      setSettingsPowerStep(MAX_POWER + 50)
      expect(useSettingsStore.getState().powerStep).toBe(MAX_POWER)
    })
  })

  describe('setSettingsRampStep', () => {
    it('updates the ramp step', () => {
      setSettingsRampStep(10)
      expect(useSettingsStore.getState().rampStep).toBe(10)
    })

    it('never drops below 1', () => {
      setSettingsRampStep(0)
      expect(useSettingsStore.getState().rampStep).toBe(1)
    })
  })

  describe('setSettingsReversePause', () => {
    it('updates the pause and allows zero', () => {
      setSettingsReversePause(500)
      expect(useSettingsStore.getState().reversePause).toBe(500)

      setSettingsReversePause(0)
      expect(useSettingsStore.getState().reversePause).toBe(0)
    })

    it('does not accept negative values', () => {
      setSettingsReversePause(-100)
      expect(useSettingsStore.getState().reversePause).toBe(0)
    })
  })

  describe('setSettingsHeartbeatInterval', () => {
    it('updates the interval', () => {
      setSettingsHeartbeatInterval(500)
      expect(useSettingsStore.getState().heartbeatInterval).toBe(500)
    })

    it('never drops below 1', () => {
      setSettingsHeartbeatInterval(0)
      expect(useSettingsStore.getState().heartbeatInterval).toBe(1)
    })
  })

  describe('setSettingsWriteType', () => {
    it('updates the write type', () => {
      setSettingsWriteType('withoutResponse')
      expect(useSettingsStore.getState().writeType).toBe('withoutResponse')
    })

    it('keeps the same state object when nothing changed', () => {
      const before = useSettingsStore.getState()

      setSettingsWriteType('withResponse')
      expect(useSettingsStore.getState()).toBe(before)
    })
  })

  describe('setSettingsScanFilter', () => {
    it('updates the scan filter', () => {
      setSettingsScanFilter('all')
      expect(useSettingsStore.getState().scanFilter).toBe('all')
    })
  })

  describe('resetSettings', () => {
    it('restores defaults', () => {
      setSettingsMotorPort(2)
      setSettingsDefaultPower(60)
      setSettingsRampStep(10)
      setSettingsWriteType('withoutResponse')

      resetSettings()

      expect(useSettingsStore.getState()).toEqual(DEFAULT_SETTINGS)
    })
  })
})
