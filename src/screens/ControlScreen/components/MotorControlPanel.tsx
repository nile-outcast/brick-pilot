import { useHubStore } from '@/features/hub-connection';
import { useMotorStore } from '@/features/motor-control';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ControlModeSwitch } from './ControlModeSwitch';
import { DriveButtons } from './DriveButtons';
import { DriveJoystick } from './DriveJoystick';
import { MotorPortsBadge } from './MotorPortsBadge';
import { PowerSlider } from './PowerSlider';

export function MotorControlPanel() {
  const motorPorts = useHubStore(state => state.motorPorts);
  const controlMode = useMotorStore(state => state.controlMode);

  const hasMotors = motorPorts.length > 0;

  return (
    <View>
      <View style={styles.header}>
        <MotorPortsBadge />
        {hasMotors && <ControlModeSwitch />}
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
  );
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
});
