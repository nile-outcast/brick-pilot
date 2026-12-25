import { MAX_POWER, MIN_POWER, POWER_STEP } from '@/shared/config/constants'

import type { Settings } from './types'

/**
 * Default settings. Values match the behaviour that was previously hardcoded.
 */
export const DEFAULT_SETTINGS: Settings = {
  motorPort: null,
  defaultPower: 80,
  minPower: MIN_POWER,
  maxPower: MAX_POWER,
  powerStep: POWER_STEP,
  rampStep: 25,
  reversePause: 250,
  heartbeatInterval: 250,
  writeType: 'withResponse',
  scanFilter: 'hubName',
}
