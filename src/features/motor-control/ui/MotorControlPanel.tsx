import React from 'react'
import { StyleSheet, View } from 'react-native'

import { MotorPortsBadge, useHubStore } from '@/entities/hub'
import { ROUTES, useAppNavigation } from '@/shared/navigation'
import { spacing } from '@/shared/theme'
import { IconButton } from '@/shared/ui'
import { SettingsIcon } from '@/shared/ui/icons'

import { useMotorStore } from '../model/motorStore'

import { ControlModeSwitch } from './ControlModeSwitch'
import { DriveButtons } from './DriveButtons'
import { DriveJoystick } from './DriveJoystick'
import { PowerSlider } from './PowerSlider'

export function MotorControlPanel() {
  const motorPorts = useHubStore(state => state.motorPorts)
  const controlMode = useMotorStore(state => state.controlMode)
  const navigation = useAppNavigation()

  const hasMotors = motorPorts.length > 0

  return (
    <View>
      <View style={styles.header}>
        <MotorPortsBadge />

        {hasMotors && (
          <View style={styles.actions}>
            <ControlModeSwitch />
            <IconButton
              icon={SettingsIcon}
              variant="surface"
              accessibilityLabel="Настройки мотора"
              onPress={() => navigation.navigate(ROUTES.motorSettings)}
            />
          </View>
        )}
      </View>

      {hasMotors &&
        (controlMode === 'joystick' ? (
          <DriveJoystick />
        ) : (
          <>
            <PowerSlider />
            <DriveButtons />
          </>
        ))}
    </View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
})
