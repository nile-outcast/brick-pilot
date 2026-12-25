import Slider from '@react-native-community/slider'
import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { useSettingsStore } from '@/entities/settings'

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
        minimumTrackTintColor="#3b82f6"
        maximumTrackTintColor="#334155"
        thumbTintColor="#3b82f6"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  label: {
    marginBottom: 8,
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  slider: {
    width: '100%',
    height: 40,
  },
})
