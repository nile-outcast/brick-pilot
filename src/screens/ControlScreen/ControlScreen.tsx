import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Screen } from '../../shared/ui/Screen';
import { useHubConnection } from '../../features/hub-connection';
import { useMotorControl } from '../../features/motor-control';
import {
  HubStatusBar,
  MotorPortsBadge,
  PowerSlider,
  DriveButtons,
} from './components';

export function ControlScreen() {
  const {
    status,
    devices,
    motorPorts,
    scan,
    cancelScan,
    connect,
    disconnect,
  } = useHubConnection();

  const isReady = status === 'ready';
  const hasMotors = motorPorts.length > 0;

  const {
    power,
    setPower,
    direction,
    startForward,
    startBackward,
    stop,
  } = useMotorControl(isReady);

  const canControl = isReady && hasMotors;

  return (
    <Screen>
      <View style={styles.content}>
        <HubStatusBar
          status={status}
          devices={devices}
          onScan={scan}
          onCancelScan={cancelScan}
          onConnect={connect}
          onDisconnect={disconnect}
        />

        <MotorPortsBadge motorPorts={motorPorts} isConnected={isReady} />

        <PowerSlider
          power={power}
          onValueChange={setPower}
          disabled={!canControl}
        />

        <DriveButtons
          direction={direction}
          disabled={!canControl}
          onStartForward={startForward}
          onStartBackward={startBackward}
          onStop={stop}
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