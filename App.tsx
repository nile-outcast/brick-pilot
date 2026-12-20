/**
 * BrickPilot - LEGO WeDo 2.0 compatible motor controller
 *
 * @format
 */

import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ControlScreen } from './src/screens/ControlScreen';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <ControlScreen />
    </SafeAreaProvider>
  );
}

export default App;
