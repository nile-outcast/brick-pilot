import type { Nullable } from 'typescript-extended-types'
import { create } from 'zustand'

import type { BleScanFilter, BleWriteType } from '@/shared/ble/types'
import { MAX_POWER } from '@/shared/config/constants'

import { DEFAULT_SETTINGS } from './defaults'
import type { Settings } from './types'

/**
 * Clamp and round a numeric setting into the given range.
 */
const clampNumber = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, Math.round(value)))

/**
 * Single source of truth for user settings.
 * Written by settings actions (outside React), read via useSettingsStore selectors.
 */
export const useSettingsStore = create<Settings>(() => ({
  ...DEFAULT_SETTINGS,
}))

/**
 * Set the motor port. null means auto-detection from Port Type events.
 */
export const setSettingsMotorPort = (motorPort: Nullable<number>): void => {
  useSettingsStore.setState(prev =>
    Object.is(prev.motorPort, motorPort) ? prev : { motorPort },
  )
}

/**
 * Set the default power. Clamped to minPower..maxPower.
 */
export const setSettingsDefaultPower = (defaultPower: number): void => {
  useSettingsStore.setState(prev => {
    const next = clampNumber(defaultPower, prev.minPower, prev.maxPower)

    return prev.defaultPower === next ? prev : { defaultPower: next }
  })
}

/**
 * Set the minimum power. Clamped to 0..maxPower: some motor sets run below
 * the default MIN_POWER, so 0 is allowed; the default stays at MIN_POWER.
 * defaultPower is raised when it falls below the new limit.
 */
export const setSettingsMinPower = (minPower: number): void => {
  useSettingsStore.setState(prev => {
    const next = clampNumber(minPower, 0, prev.maxPower)

    if (prev.minPower === next) {
      return prev
    }

    return {
      minPower: next,
      defaultPower: Math.max(prev.defaultPower, next),
    }
  })
}

/**
 * Set the maximum power. Clamped to minPower..MAX_POWER.
 * defaultPower is lowered when it exceeds the new limit.
 */
export const setSettingsMaxPower = (maxPower: number): void => {
  useSettingsStore.setState(prev => {
    const next = clampNumber(maxPower, prev.minPower, MAX_POWER)

    if (prev.maxPower === next) {
      return prev
    }

    return {
      maxPower: next,
      defaultPower: Math.min(prev.defaultPower, next),
    }
  })
}

/**
 * Set the power quantization step. Minimum is 1 so the value stays usable.
 */
export const setSettingsPowerStep = (powerStep: number): void => {
  useSettingsStore.setState(prev => {
    const next = clampNumber(powerStep, 1, MAX_POWER)

    return prev.powerStep === next ? prev : { powerStep: next }
  })
}

/**
 * Set the ramp step. Minimum is 1 so power always progresses.
 */
export const setSettingsRampStep = (rampStep: number): void => {
  useSettingsStore.setState(prev => {
    const next = clampNumber(rampStep, 1, MAX_POWER)

    return prev.rampStep === next ? prev : { rampStep: next }
  })
}

/**
 * Set the reverse pause duration. Zero disables the pause.
 */
export const setSettingsReversePause = (reversePause: number): void => {
  useSettingsStore.setState(prev => {
    const next = clampNumber(reversePause, 0, 10000)

    return prev.reversePause === next ? prev : { reversePause: next }
  })
}

/**
 * Set the heartbeat interval. Minimum is 1 ms so the timer stays valid.
 */
export const setSettingsHeartbeatInterval = (
  heartbeatInterval: number,
): void => {
  useSettingsStore.setState(prev => {
    const next = clampNumber(heartbeatInterval, 1, 10000)

    return prev.heartbeatInterval === next ? prev : { heartbeatInterval: next }
  })
}

/**
 * Set the BLE characteristic write mode.
 */
export const setSettingsWriteType = (writeType: BleWriteType): void => {
  useSettingsStore.setState(prev =>
    prev.writeType === writeType ? prev : { writeType },
  )
}

/**
 * Set the device filter used while scanning.
 */
export const setSettingsScanFilter = (scanFilter: BleScanFilter): void => {
  useSettingsStore.setState(prev =>
    prev.scanFilter === scanFilter ? prev : { scanFilter },
  )
}

/**
 * Reset settings to defaults.
 */
export const resetSettings = (): void => {
  useSettingsStore.setState({ ...DEFAULT_SETTINGS })
}
