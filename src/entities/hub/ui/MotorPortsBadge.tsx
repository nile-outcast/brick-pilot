import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { colors, spacing, typography } from '@/shared/theme'

import { useHubStore } from '../model/hubStore'

export function MotorPortsBadge() {
  const motorPorts = useHubStore(state => state.motorPorts)
  const hasMotors = motorPorts.length > 0

  return (
    <View style={styles.container}>
      {hasMotors ? (
        <Text style={styles.text}>
          Мотор: {motorPorts.map(p => `порт ${p}`).join(', ')}
        </Text>
      ) : (
        <Text style={styles.warning}>Мотор не найден</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  text: {
    ...typography.bodyStrong,
    color: colors.success,
  },
  warning: {
    ...typography.bodyStrong,
    color: colors.warning,
  },
})
