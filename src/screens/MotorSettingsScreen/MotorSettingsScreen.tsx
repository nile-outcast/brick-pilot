import React from 'react'
import { ScrollView, StyleSheet } from 'react-native'

import { MotorSettingsPanel } from '@/features/motor-control'
import { useAppNavigation } from '@/shared/navigation/useAppNavigation'
import { AppBar } from '@/shared/ui/AppBar'
import { Screen } from '@/shared/ui/Screen'

const TITLE = 'Настройки мотора'

export function MotorSettingsScreen() {
  const navigation = useAppNavigation()

  return (
    <Screen>
      <AppBar title={TITLE} onBack={navigation.goBack} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <MotorSettingsPanel />
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 24,
  },
})
