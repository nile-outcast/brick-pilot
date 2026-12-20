import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface MotorPortsBadgeProps {
  motorPorts: Array<number>;
  isConnected: boolean;
}

export function MotorPortsBadge({
  motorPorts,
  isConnected,
}: MotorPortsBadgeProps) {
  if (!isConnected) {
    return null;
  }

  const hasMotors = motorPorts.length > 0;

  return (
    <View style={styles.container}>
      {hasMotors ? (
        <Text style={styles.text}>
          Мотор: {motorPorts.map(p => `порт ${p}`).join(', ')}
        </Text>
      ) : (
        <Text style={styles.warning}>Мотор не найден</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  text: {
    color: '#22c55e',
    fontSize: 14,
    fontWeight: '500',
  },
  warning: {
    color: '#f59e0b',
    fontSize: 14,
    fontWeight: '500',
  },
});
