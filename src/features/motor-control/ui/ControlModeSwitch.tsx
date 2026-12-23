import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { motorActions } from '../model/motorActions'
import type { MotorControlMode } from '../model/motorStore'
import { useMotorStore } from '../model/motorStore'

const OPTIONS: Array<{ mode: MotorControlMode; label: string }> = [
  { mode: 'buttons', label: 'Кнопки' },
  { mode: 'joystick', label: 'Джойстик' },
]

export function ControlModeSwitch() {
  const mode = useMotorStore(state => state.controlMode)

  return (
    <View style={styles.container}>
      {OPTIONS.map(option => {
        const isActive = option.mode === mode

        return (
          <Pressable
            key={option.mode}
            style={[styles.segment, isActive && styles.activeSegment]}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => motorActions.setControlMode(option.mode)}
          >
            <Text style={[styles.label, isActive && styles.activeLabel]}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 2,
  },
  segment: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  activeSegment: {
    backgroundColor: '#3b82f6',
  },
  label: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '600',
  },
  activeLabel: {
    color: '#ffffff',
  },
})
