import type { MotorDirection } from '@/features/motor-control';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface DriveButtonsProps {
  direction: MotorDirection;
  disabled?: boolean;
  onStartForward: () => void;
  onStartBackward: () => void;
  onStop: () => void;
}

export function DriveButtons({
  direction,
  disabled,
  onStartForward,
  onStartBackward,
  onStop,
}: DriveButtonsProps) {
  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.backward,
          direction === 'backward' && styles.active,
          pressed && styles.pressed,
          disabled && styles.disabled,
        ]}
        disabled={disabled}
        onPressIn={onStartBackward}
        onPressOut={onStop}
      >
        <Text style={styles.buttonText}>Назад</Text>
      </Pressable>

      {/* <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.stop,
          pressed && styles.pressed,
          disabled && styles.disabled,
        ]}
        disabled={disabled}
        onPress={onStop}
      >
        <Text style={styles.buttonText}>Стоп</Text>
      </Pressable> */}

      <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.forward,
          direction === 'forward' && styles.active,
          pressed && styles.pressed,
          disabled && styles.disabled,
        ]}
        disabled={disabled}
        onPressIn={onStartForward}
        onPressOut={onStop}
      >
        <Text style={styles.buttonText}>Вперёд</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forward: {
    backgroundColor: '#22c55e',
  },
  backward: {
    backgroundColor: '#3b82f6',
  },
  stop: {
    backgroundColor: '#dc2626',
  },
  active: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
});
