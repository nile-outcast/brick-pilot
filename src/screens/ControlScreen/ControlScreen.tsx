import { hubActions, useHubStore } from '@/features/hub-connection';
import { motorActions } from '@/features/motor-control';
import { Screen } from '@/shared/ui/Screen';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { HubSearchPanel, HubStatusBar, MotorControlPanel } from './components';

export function ControlScreen() {
  const status = useHubStore(state => state.status);

  useEffect(() => {
    hubActions.initialize();
    motorActions.start();

    return () => motorActions.dispose();
  }, []);

  const isReady = status === 'ready';

  return (
    <Screen>
      <View style={styles.content}>
        <HubStatusBar />

        <View style={styles.body}>
          {isReady ? <MotorControlPanel /> : <HubSearchPanel />}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
});
