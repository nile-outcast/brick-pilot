/**
 * BrickPilot - LEGO WeDo 2.0 compatible motor controller
 *
 * @format
 */

import { ControlScreen } from '@/screens/ControlScreen';
import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <ControlScreen />
    </SafeAreaProvider>
  );
}

export default App;
