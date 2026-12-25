import React from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { IconButton } from '@/shared/ui/IconButton'
import ArrowLeftIcon from '@/shared/ui/icons/ArrowLeft.svg'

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
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  title: {
    flex: 1,
    color: '#e2e8f0',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  spacer: {
    width: 40,
  },
})
