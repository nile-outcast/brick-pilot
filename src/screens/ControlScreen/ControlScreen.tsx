import { hubActions, useHubStore } from '@/features/hub-connection';
import { motorActions, useMotorStore } from '@/features/motor-control';
import { Screen } from '@/shared/ui/Screen';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { HubSearchPanel, HubStatusBar, MotorControlPanel } from './components';

export function ControlScreen() {
  const status = useHubStore(state => state.status);
  const devices = useHubStore(state => state.devices);
  const motorPorts = useHubStore(state => state.motorPorts);

  const power = useMotorStore(state => state.power);
  const direction = useMotorStore(state => state.direction);

  useEffect(() => {
    hubActions.initialize();
    motorActions.start();

    return () => motorActions.dispose();
  }, []);

  const isReady = status === 'ready';

  return (
    <Screen>
      <View style={styles.content}>
        <HubStatusBar status={status} onDisconnect={hubActions.disconnect} />

        <View style={styles.body}>
          {isReady ? (
            <MotorControlPanel
              motorPorts={motorPorts}
              power={power}
              direction={direction}
              onValueChange={motorActions.setPower}
              onStartForward={motorActions.startForward}
              onStartBackward={motorActions.startBackward}
              onStop={motorActions.stop}
            />
          ) : (
            <HubSearchPanel
              status={status}
              devices={devices}
              onScan={hubActions.scan}
              onCancelScan={hubActions.cancelScan}
              onConnect={hubActions.connect}
            />
          )}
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
