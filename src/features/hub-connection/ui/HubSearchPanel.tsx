import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { isDefined } from 'typescript-extended-types'

import { useHubStore } from '@/entities/hub'
import { colors, radii, spacing, typography } from '@/shared/theme'
import { Button } from '@/shared/ui'

import { hubActions } from '../model/hubActions'

export function HubSearchPanel() {
  const status = useHubStore(state => state.status)
  const devices = useHubStore(state => state.devices)

  if (status === 'connecting') {
    return null
  }

  const isScanning = status === 'scanning'
  const hasDevices = devices.length > 0

  return (
    <View style={styles.container}>
      {isScanning && <Text style={styles.title}>Поиск...</Text>}
      {!isScanning && hasDevices && <Text style={styles.title}>Хабы</Text>}

      {hasDevices && (
        <View style={styles.devicesList}>
          {devices.map(device => (
            <Pressable
              key={device.id}
              style={styles.deviceItem}
              onPress={() => hubActions.connect(device.id)}
            >
              <Text style={styles.deviceName}>{device.name ?? 'Unknown'}</Text>
              {isDefined(device.rssi) && (
                <Text style={styles.deviceRssi}>{device.rssi} dBm</Text>
              )}
            </Pressable>
          ))}
        </View>
      )}

      {isScanning ? (
        <Button
          title="Остановить поиск"
          variant="secondary"
          onPress={hubActions.cancelScan}
        />
      ) : (
        <Button title="Найти хабы" onPress={hubActions.scan} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    margin: spacing.lg,
  },
  title: {
    ...typography.bodyStrong,
    color: colors.textStrong,
    marginBottom: spacing.md,
  },
  devicesList: {
    marginBottom: spacing.md,
  },
  deviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  deviceName: {
    ...typography.bodyStrong,
    color: colors.textStrong,
  },
  deviceRssi: {
    ...typography.label,
    color: colors.textMuted,
  },
})
