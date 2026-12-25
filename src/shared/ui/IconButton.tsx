import type { FC } from 'react'
import React from 'react'
import type { PressableProps, StyleProp, ViewStyle } from 'react-native'
import { Pressable, StyleSheet } from 'react-native'
import type { SvgProps } from 'react-native-svg'

import { colors, radii, spacing } from '@/shared/theme'

import { stateStyles } from './stateStyles'

interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  icon: FC<SvgProps>
  variant?: 'ghost' | 'surface' | 'danger'
  color?: string
  size?: number
  /**
   * Extra style merged after the built-in ones. Only a plain style is
   * accepted: the pressed state is handled by the component itself, so a
   * style callback would be ambiguous here.
   */
  style?: StyleProp<ViewStyle>
}

const DEFAULT_ICON_SIZE = 24

/**
 * Square pressable with a single SVG icon.
 * `accessibilityLabel` is required by PressableProps, so the button is
 * always announced by screen readers.
 */
export function IconButton({
  icon: Icon,
  variant = 'ghost',
  color = colors.text,
  size = DEFAULT_ICON_SIZE,
  style,
  disabled,
  ...rest
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && stateStyles.pressed,
        disabled && stateStyles.disabled,
        style,
      ]}
      {...rest}
    >
      <Icon width={size} height={size} color={color} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    borderRadius: radii.md,
  },
  ghost: {},
  surface: {
    backgroundColor: colors.surface,
  },
  danger: {
    backgroundColor: colors.dangerFill,
  },
})
