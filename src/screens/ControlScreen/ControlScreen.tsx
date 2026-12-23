import React, { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'

import { useHubStore } from '@/entities/hub'
import {
  HubSearchPanel,
  HubStatusBar,
  hubActions,
} from '@/features/hub-connection'
import { MotorControlPanel, motorActions } from '@/features/motor-control'
import { Screen } from '@/shared/ui/Screen'

export function ControlScreen() {
  const status = useHubStore(state => state.status)

  useEffect(() => {
    hubActions.initialize()
    motorActions.start()

    return () => motorActions.dispose()
  }, [])

  const isReady = status === 'ready'

  return (
    <Screen>
      <View style={styles.content}>
        <HubStatusBar />

        <View style={styles.body}>
          {isReady ? <MotorControlPanel /> : <HubSearchPanel />}
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
})
