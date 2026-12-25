import React from 'react'
import { StyleSheet, View } from 'react-native'

import { spacing } from '@/shared/theme'
import { Button } from '@/shared/ui'

import { motorActions } from '../model/motorActions'

export function DriveButtons() {
  return (
    <View style={styles.container}>
      <Button
        title="Назад"
        variant="primary"
        size="lg"
        style={styles.button}
        onPressIn={motorActions.startBackward}
        onPressOut={motorActions.stop}
      />

      <Button
        title="Вперёд"
        variant="success"
        size="lg"
        style={styles.button}
        onPressIn={motorActions.startForward}
        onPressOut={motorActions.stop}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
})
