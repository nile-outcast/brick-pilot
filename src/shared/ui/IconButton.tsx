import type { FC } from 'react'
import React from 'react'
import type { PressableProps, StyleProp, ViewStyle } from 'react-native'
import { Pressable, StyleSheet } from 'react-native'
import type { SvgProps } from 'react-native-svg'

interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  icon: FC<SvgProps>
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
const DEFAULT_ICON_COLOR = '#e2e8f0'

/**
 * Square pressable with a single SVG icon.
 * `accessibilityLabel` is required by PressableProps, so the button is
 * always announced by screen readers.
 */
export function IconButton({
  icon: Icon,
  color = DEFAULT_ICON_COLOR,
  size = DEFAULT_ICON_SIZE,
  style,
  ...rest
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      style={({ pressed }) => [styles.base, pressed && styles.pressed, style]}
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
    padding: 8,
    borderRadius: 10,
  },
  pressed: {
    opacity: 0.6,
  },
})
