import type { HubDevice, HubStatus } from '@/shared/ble/types';
import { Button } from '@/shared/ui/Button';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { isDefined } from 'typescript-extended-types';

interface HubSearchPanelProps {
  status: HubStatus;
  devices: Array<HubDevice>;
  onScan: () => void;
  onCancelScan: () => void;
  onConnect: (deviceId: string) => void;
}

export function HubSearchPanel({
  status,
  devices,
  onScan,
  onCancelScan,
  onConnect,
}: HubSearchPanelProps) {
  if (status === 'connecting') {
    return null;
  }

  const isScanning = status === 'scanning';
  const hasDevices = devices.length > 0;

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
              onPress={() => onConnect(device.id)}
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
          onPress={onCancelScan}
        />
      ) : (
        <Button title="Найти хабы" onPress={onScan} />
      )}
    </View>
  );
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
});
