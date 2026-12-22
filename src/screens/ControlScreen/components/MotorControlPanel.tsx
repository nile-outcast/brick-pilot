import { useHubStore } from '@/features/hub-connection';
import React from 'react';
import { View } from 'react-native';
import { DriveButtons } from './DriveButtons';
import { MotorPortsBadge } from './MotorPortsBadge';
import { PowerSlider } from './PowerSlider';

export function MotorControlPanel() {
  const motorPorts = useHubStore(state => state.motorPorts);

  const hasMotors = motorPorts.length > 0;

  return (
    <View>
      <MotorPortsBadge />

      {hasMotors && (
        <>
          <PowerSlider />
          <DriveButtons />
        </>
      )}
    </View>
  );
}
