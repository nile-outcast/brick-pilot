import { StyleSheet } from 'react-native'

import { opacity } from '@/shared/theme'

export const stateStyles = StyleSheet.create({
  pressed: {
    opacity: opacity.pressed,
  },
  disabled: {
    opacity: opacity.disabled,
  },
})
