import { motorActions, useMotorStore } from '@/features/motor-control';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export function DriveButtons() {
  const direction = useMotorStore(state => state.direction);

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.backward,
          direction === 'backward' && styles.active,
          pressed && styles.pressed,
        ]}
        onPressIn={motorActions.startBackward}
        onPressOut={motorActions.stop}
      >
        <Text style={styles.buttonText}>Назад</Text>
      </Pressable>

      {/* <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.stop,
          pressed && styles.pressed,
        ]}
        onPress={motorActions.stop}
      >
        <Text style={styles.buttonText}>Стоп</Text>
      </Pressable> */}

      <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.forward,
          direction === 'forward' && styles.active,
          pressed && styles.pressed,
        ]}
        onPressIn={motorActions.startForward}
        onPressOut={motorActions.stop}
      >
        <Text style={styles.buttonText}>Вперёд</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 16,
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
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
});
