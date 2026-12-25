import type { TextStyle } from 'react-native'

export const fontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
} as const

export const fontWeights = {
  regular: '400',
  semibold: '600',
  bold: '700',
} as const

export const typography = {
  caption: { fontSize: fontSizes.xs, fontWeight: fontWeights.regular },
  captionStrong: { fontSize: fontSizes.xs, fontWeight: fontWeights.semibold },
  label: { fontSize: fontSizes.sm, fontWeight: fontWeights.regular },
  labelStrong: { fontSize: fontSizes.sm, fontWeight: fontWeights.semibold },
  body: { fontSize: fontSizes.md, fontWeight: fontWeights.regular },
  bodyStrong: { fontSize: fontSizes.md, fontWeight: fontWeights.semibold },
  title: { fontSize: fontSizes.lg, fontWeight: fontWeights.semibold },
  buttonLarge: { fontSize: fontSizes.lg, fontWeight: fontWeights.bold },
} as const satisfies Record<string, TextStyle>
