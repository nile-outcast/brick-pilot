import React from 'react'
import type {
  PressableProps,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native'
import { Pressable, StyleSheet, Text } from 'react-native'

import { colors, radii, spacing, typography } from '@/shared/theme'

import { stateStyles } from './stateStyles'

interface ButtonProps extends PressableProps {
  title: string
  variant?: 'primary' | 'secondary' | 'success' | 'danger'
  size?: 'md' | 'lg'
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
}

/**
 * Simple pressable button with variants and sizes.
 */
export function Button({
  title,
  variant = 'primary',
  size = 'md',
  style,
  textStyle,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        styles[size],
        styles[variant],
        pressed && stateStyles.pressed,
        disabled && stateStyles.disabled,
        style,
      ]}
      {...rest}
    >
      <Text
        style={[
          styles.text,
          size === 'lg' ? styles.largeText : styles.mediumText,
          textStyle,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  md: {
    paddingVertical: spacing.md,
    borderRadius: radii.md,
  },
  lg: {
    paddingVertical: spacing.xl,
    borderRadius: radii.lg,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surfaceMuted,
  },
  success: {
    backgroundColor: colors.success,
  },
  danger: {
    backgroundColor: colors.dangerFill,
  },
  text: {
    color: colors.textOnAccent,
  },
  mediumText: typography.bodyStrong,
  largeText: typography.buttonLarge,
})
