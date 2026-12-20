import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';

interface PowerSliderProps {
  power: number;
  onValueChange: (value: number) => void;
  disabled?: boolean;
}

export function PowerSlider({ power, onValueChange, disabled }: PowerSliderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Мощность: {power}%</Text>
      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={100}
        step={5}
        value={power}
        onValueChange={onValueChange}
        minimumTrackTintColor="#3b82f6"
        maximumTrackTintColor="#334155"
        thumbTintColor="#3b82f6"
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  label: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  slider: {
    width: '100%',
    height: 40,
  },
});