import React from 'react'
import { StyleSheet, View } from 'react-native'

import {
  setSettingsDefaultPower,
  setSettingsMaxPower,
  setSettingsMinPower,
  setSettingsPowerStep,
  setSettingsRampStep,
  useSettingsStore,
} from '@/entities/settings'
import { MAX_POWER, TICK_INTERVAL } from '@/shared/config'
import { spacing } from '@/shared/theme'
import { NumberInput } from '@/shared/ui'

/**
 * Editable motor settings. The motor port is detected automatically from
 * Port Type events and is not editable here.
 */
export function MotorSettingsPanel() {
  const minPower = useSettingsStore(state => state.minPower)
  const maxPower = useSettingsStore(state => state.maxPower)
  const defaultPower = useSettingsStore(state => state.defaultPower)
  const powerStep = useSettingsStore(state => state.powerStep)
  const rampStep = useSettingsStore(state => state.rampStep)

  return (
    <View style={styles.container}>
      <NumberInput
        label="Минимальная мощность, %"
        value={minPower}
        min={0}
        max={maxPower}
        onChange={setSettingsMinPower}
      />

      <NumberInput
        label="Максимальная мощность, %"
        value={maxPower}
        min={minPower}
        max={MAX_POWER}
        onChange={setSettingsMaxPower}
      />

      <NumberInput
        label="Мощность по умолчанию, %"
        value={defaultPower}
        min={minPower}
        max={maxPower}
        onChange={setSettingsDefaultPower}
      />

      <NumberInput
        label="Шаг изменения мощности, %"
        value={powerStep}
        min={1}
        max={MAX_POWER}
        onChange={setSettingsPowerStep}
      />

      <NumberInput
        label={`Шаг разгона за тик (${TICK_INTERVAL} мс), %`}
        value={rampStep}
        min={1}
        max={MAX_POWER}
        onChange={setSettingsRampStep}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
})
