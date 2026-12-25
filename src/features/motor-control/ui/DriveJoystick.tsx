import React, { useCallback, useMemo, useRef, useState } from 'react'
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native'
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native'

import { useSettingsStore } from '@/entities/settings'
import { colors, spacing, typography } from '@/shared/theme'

import { getJoystickPower } from '../model/joystickPower'
import { motorActions } from '../model/motorActions'

/** Height of the touch area and of the thumb */
const THUMB_SIZE = 64
/** Height of the visible rail the thumb slides along */
const TRACK_HEIGHT = 24

export function DriveJoystick() {
  const position = useRef(new Animated.Value(0)).current
  const widthRef = useRef(0)
  const trackLeftRef = useRef(0)
  const lastPowerRef = useRef(0)
  const maxPower = useSettingsStore(state => state.maxPower)
  const minPower = useSettingsStore(state => state.minPower)
  const powerStep = useSettingsStore(state => state.powerStep)

  const [trackWidth, setTrackWidth] = useState(0)
  const [signedPower, setSignedPower] = useState(0)

  // On Android locationX becomes relative to a parent view once the finger
  // leaves the track, so track-relative math is done from absolute pageX.
  const handleTouch = useCallback(
    (pageX: number) => {
      const width = widthRef.current

      if (width <= 0) {
        return
      }

      const half = width / 2
      const offset = Math.max(
        -1,
        Math.min(1, (pageX - trackLeftRef.current - half) / half),
      )

      position.stopAnimation()
      position.setValue(offset)

      const power = getJoystickPower(offset, minPower, maxPower, powerStep)

      if (power !== lastPowerRef.current) {
        lastPowerRef.current = power
        setSignedPower(power)
        motorActions.drive(power)
      }
    },
    [position, minPower, maxPower, powerStep],
  )

  const release = useCallback(() => {
    lastPowerRef.current = 0
    setSignedPower(0)
    Animated.spring(position, {
      toValue: 0,
      speed: 20,
      bounciness: 0,
      useNativeDriver: true,
    }).start()
    motorActions.stop()
  }, [position])

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (event: GestureResponderEvent) => {
          const { pageX, locationX } = event.nativeEvent
          trackLeftRef.current = pageX - locationX
          handleTouch(pageX)
        },
        onPanResponderMove: (event: GestureResponderEvent) =>
          handleTouch(event.nativeEvent.pageX),
        onPanResponderRelease: release,
        onPanResponderTerminate: release,
      }),
    [handleTouch, release],
  )

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width
    widthRef.current = width
    setTrackWidth(width)
  }, [])

  const maxOffset = Math.max(0, trackWidth / 2 - THUMB_SIZE / 2)
  const translateX = useMemo(
    () =>
      position.interpolate({
        inputRange: [-1, 1],
        outputRange: [-maxOffset, maxOffset],
      }),
    [position, maxOffset],
  )

  const isForward = signedPower > 0
  const isBackward = signedPower < 0
  const label = isForward
    ? `Вперёд: ${signedPower}%`
    : isBackward
    ? `Назад: ${Math.abs(signedPower)}%`
    : 'Стоп'

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.label,
          isForward && styles.forwardLabel,
          isBackward && styles.backwardLabel,
        ]}
      >
        {label}
      </Text>

      <View
        style={styles.track}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        <View style={styles.rail} />

        <Animated.View
          style={[
            styles.thumb,
            isForward && styles.forwardThumb,
            isBackward && styles.backwardThumb,
            { transform: [{ translateX }] },
          ]}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.lg,
  },
  label: {
    ...typography.bodyStrong,
    color: colors.textStrong,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  forwardLabel: {
    color: colors.success,
  },
  backwardLabel: {
    color: colors.primary,
  },
  track: {
    height: THUMB_SIZE,
    justifyContent: 'center',
  },
  rail: {
    width: '100%',
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: colors.surfaceMuted,
  },
  thumb: {
    position: 'absolute',
    left: '50%',
    top: 0,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    marginLeft: -THUMB_SIZE / 2,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: colors.text,
    borderWidth: 2,
    borderColor: colors.textStrong,
    pointerEvents: 'none',
  },
  forwardThumb: {
    backgroundColor: colors.success,
  },
  backwardThumb: {
    backgroundColor: colors.primary,
  },
})
