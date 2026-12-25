/**
 * BrickPilot - LEGO WeDo 2.0 compatible motor controller
 *
 * @format
 */

import React from 'react'
import { StatusBar } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { RootNavigator } from '@/app/navigation/RootNavigator'

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <RootNavigator />
    </SafeAreaProvider>
  )
}

export default App
