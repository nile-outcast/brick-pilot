import type { Optional } from 'typescript-extended-types'

/**
 * Route names used by the root stack navigator.
 */
export const ROUTES = {
  control: 'Control',
  motorSettings: 'MotorSettings',
} as const

/**
 * Root stack routes. Screens currently take no parameters.
 */
export type RootStackParamList = {
  Control: Optional<never>
  MotorSettings: Optional<never>
}
