import type { MotorDirection } from '@/features/motor-control';
import React from 'react';
import { View } from 'react-native';
import { DriveButtons } from './DriveButtons';
import { MotorPortsBadge } from './MotorPortsBadge';
import { PowerSlider } from './PowerSlider';

interface MotorControlPanelProps {
  motorPorts: Array<number>;
  power: number;
  direction: MotorDirection;
  onValueChange: (value: number) => void;
  onStartForward: () => void;
  onStartBackward: () => void;
  onStop: () => void;
}

export function MotorControlPanel({
  motorPorts,
  power,
  direction,
  onValueChange,
  onStartForward,
  onStartBackward,
  onStop,
}: MotorControlPanelProps) {
  const hasMotors = motorPorts.length > 0;

  return (
    <View>
      <MotorPortsBadge motorPorts={motorPorts} isConnected />

      {hasMotors && (
        <>
          <PowerSlider power={power} onValueChange={onValueChange} />
          <DriveButtons
            direction={direction}
            onStartForward={onStartForward}
            onStartBackward={onStartBackward}
            onStop={onStop}
          />
        </>
      )}
    </View>
  );
}
