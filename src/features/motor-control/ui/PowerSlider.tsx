import Slider from '@react-native-community/slider'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { useSettingsStore } from '@/entities/settings'
import { colors, spacing, typography } from '@/shared/theme'

import { motorActions } from '../model/motorActions'
import { useMotorStore } from '../model/motorStore'

export function PowerSlider() {
  const power = useMotorStore(state => state.power)
  const minPower = useSettingsStore(state => state.minPower)
  const maxPower = useSettingsStore(state => state.maxPower)
  const powerStep = useSettingsStore(state => state.powerStep)

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Мощность: {power}%</Text>
      <Slider
        style={styles.slider}
        minimumValue={minPower}
        maximumValue={maxPower}
        step={powerStep}
        value={power}
        onValueChange={motorActions.setPower}
        minimumTrackTintColor={colors.primary}
        maximumTrackTintColor={colors.surfaceMuted}
        thumbTintColor={colors.primary}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
  },
  label: {
    ...typography.bodyStrong,
    marginBottom: spacing.sm,
    color: colors.textStrong,
    textAlign: 'center',
  },
  slider: {
    width: '100%',
    height: 40,
  },
})
