import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { isDefined } from 'typescript-extended-types'

import { useHubStore } from '@/entities/hub'
import { Button } from '@/shared/ui/Button'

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
    margin: 16,
  },
  title: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  devicesList: {
    marginBottom: 12,
  },
  deviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#334155',
    borderRadius: 8,
    marginBottom: 6,
  },
  deviceName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  deviceRssi: {
    color: '#94a3b8',
    fontSize: 14,
  },
})
