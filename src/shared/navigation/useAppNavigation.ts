import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'

import type { RootStackParamList } from './routes'

export type AppNavigation = NativeStackNavigationProp<RootStackParamList>

/**
 * Typed navigation handle for the root stack.
 */
export function useAppNavigation(): AppNavigation {
  return useNavigation<AppNavigation>()
}
