import React from 'react'
import { StyleSheet, View } from 'react-native'

import { MotorPortsBadge, useHubStore } from '@/entities/hub'
import { ROUTES } from '@/shared/navigation/routes'
import { useAppNavigation } from '@/shared/navigation/useAppNavigation'
import { IconButton } from '@/shared/ui/IconButton'
import SettingsIcon from '@/shared/ui/icons/Settings.svg'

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
              accessibilityLabel="Настройки мотора"
              onPress={() => navigation.navigate(ROUTES.motorSettings)}
              style={styles.iconButton}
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
    gap: 12,
    paddingHorizontal: 16,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
})
