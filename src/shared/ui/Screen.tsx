import React from 'react'
import type { ViewStyle } from 'react-native'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors } from '@/shared/theme'

interface ScreenProps {
  children: React.ReactNode
  style?: ViewStyle
}

/**
 * Full-screen container that respects safe area insets.
 */
export function Screen({ children, style }: ScreenProps) {
  const insets = useSafeAreaInsets()

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
        style,
      ]}
    >
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
})
