import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { colors, radii, spacing, typography } from '@/shared/theme'
import { stateStyles } from '@/shared/ui'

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
            style={({ pressed }) => [
              styles.segment,
              isActive && styles.activeSegment,
              pressed && stateStyles.pressed,
            ]}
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
    backgroundColor: colors.surface,
    borderRadius: radii.md,
  },
  segment: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
  },
  activeSegment: {
    backgroundColor: colors.primary,
  },
  label: {
    ...typography.labelStrong,
    color: colors.textMuted,
    lineHeight: 24,
  },
  activeLabel: {
    color: colors.textStrong,
  },
})
