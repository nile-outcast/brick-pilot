import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { colors, spacing, typography } from '@/shared/theme'
import { ArrowLeftIcon } from '@/shared/ui/icons'

import { IconButton } from './IconButton'

interface AppBarProps {
  title: string
  onBack: () => void
}

/**
 * Screen header with a back button and a centered title.
 */
export function AppBar({ title, onBack }: AppBarProps) {
  return (
    <View style={styles.bar}>
      <IconButton
        icon={ArrowLeftIcon}
        accessibilityLabel="Назад"
        onPress={onBack}
      />

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.spacer} />
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
  },
  title: {
    ...typography.title,
    flex: 1,
    color: colors.text,
    textAlign: 'center',
  },
  spacer: {
    width: 40,
  },
})
