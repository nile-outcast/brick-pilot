import { useHubStore } from '@/features/hub-connection';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function MotorPortsBadge() {
  const motorPorts = useHubStore(state => state.motorPorts);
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
