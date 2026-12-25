import { palette } from './palette'

export const colors = {
  background: palette.slate950,
  surface: palette.slate900,
  surfaceMuted: palette.slate800,
  border: palette.slate800,
  text: palette.slate200,
  textStrong: palette.white,
  textLabel: palette.slate300,
  textMuted: palette.slate500,
  textSubtle: palette.slate700,
  textOnAccent: palette.white,
  primary: palette.blue500,
  success: palette.green500,
  warning: palette.amber500,
  danger: palette.red500,
  dangerFill: palette.red600,
} as const
