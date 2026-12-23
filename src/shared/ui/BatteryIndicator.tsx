import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

const LOW_BATTERY_THRESHOLD = 20
const MEDIUM_BATTERY_THRESHOLD = 50
const BATTERY_INNER_WIDTH = 25

const getBatteryColor = (level: number): string => {
  if (level <= LOW_BATTERY_THRESHOLD) {
    return '#ef4444'
  }

  if (level <= MEDIUM_BATTERY_THRESHOLD) {
    return '#f59e0b'
  }

  return '#22c55e'
}

interface BatteryIndicatorProps {
  level: number
}

/**
 * Battery level indicator: filled battery icon with percentage text.
 * Color depends on the level: red <= 20%, amber <= 50%, green otherwise.
 */
export function BatteryIndicator({ level }: BatteryIndicatorProps) {
  const clamped = Math.max(0, Math.min(100, level))
  const color = getBatteryColor(clamped)
  const fillWidth = Math.round((clamped / 100) * BATTERY_INNER_WIDTH)

  return (
    <View style={styles.container}>
      <View style={[styles.frame, { borderColor: color }]}>
        {fillWidth > 0 && (
          <View
            style={[styles.fill, { backgroundColor: color, width: fillWidth }]}
          />
        )}
      </View>
      <View style={[styles.tip, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{clamped}%</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  frame: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: 28,
    height: 14,
    borderWidth: 1.5,
    borderRadius: 3,
  },
  fill: {
    height: 8,
  },
  tip: {
    marginLeft: -3,
    width: 2,
    height: 6,
    borderRadius: 1,
  },
  text: {
    marginLeft: 3,
    fontSize: 13,
    fontWeight: '600',
  },
})
