import { hubActions, useHubStore } from '@/features/hub-connection';
import { motorActions, useMotorStore } from '@/features/motor-control';
import { Screen } from '@/shared/ui/Screen';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  DriveButtons,
  HubStatusBar,
  MotorPortsBadge,
  PowerSlider,
} from './components';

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
  const hasMotors = motorPorts.length > 0;
  const canControl = isReady && hasMotors;

  return (
    <Screen>
      <View style={styles.content}>
        <HubStatusBar
          status={status}
          devices={devices}
          onScan={hubActions.scan}
          onCancelScan={hubActions.cancelScan}
          onConnect={hubActions.connect}
          onDisconnect={hubActions.disconnect}
        />

        <MotorPortsBadge motorPorts={motorPorts} isConnected={isReady} />

        <PowerSlider
          power={power}
          onValueChange={motorActions.setPower}
          disabled={!canControl}
        />

        <DriveButtons
          direction={direction}
          disabled={!canControl}
          onStartForward={motorActions.startForward}
          onStartBackward={motorActions.startBackward}
          onStop={motorActions.stop}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
  },
});
