import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import React, { useEffect } from 'react'

import { hubActions } from '@/features/hub-connection'
import { motorActions } from '@/features/motor-control'
import { ControlScreen } from '@/screens/ControlScreen'
import { MotorSettingsScreen } from '@/screens/MotorSettingsScreen'
import type { RootStackParamList } from '@/shared/navigation'
import { ROUTES } from '@/shared/navigation'
import { colors } from '@/shared/theme'

const Stack = createNativeStackNavigator<RootStackParamList>()

/**
 * Root navigation stack. Also owns the BLE/motor lifecycle, so connection
 * survives switching between screens.
 */
export function RootNavigator() {
  useEffect(() => {
    hubActions.initialize()
    motorActions.start()

    return () => motorActions.dispose()
  }, [])

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name={ROUTES.control} component={ControlScreen} />
        <Stack.Screen
          name={ROUTES.motorSettings}
          component={MotorSettingsScreen}
        />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
