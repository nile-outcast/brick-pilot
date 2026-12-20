import type { HubDevice, HubStatus } from '@/shared/ble/types';
import { Button } from '@/shared/ui/Button';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { isDefined } from 'typescript-extended-types';

interface HubStatusBarProps {
  status: HubStatus;
  devices: Array<HubDevice>;
  onScan: () => void;
  onCancelScan: () => void;
  onConnect: (deviceId: string) => void;
  onDisconnect: () => void;
}

const STATUS_LABELS: Record<HubStatus, string> = {
  idle: 'Не подключено',
  bluetooth_off: 'Bluetooth выключен',
  permission_denied: 'Нет разрешений',
  scanning: 'Поиск...',
  connecting: 'Подключение...',
  ready: 'Подключено',
  error: 'Ошибка',
};

const STATUS_COLORS: Record<HubStatus, string> = {
  idle: '#94a3b8',
  bluetooth_off: '#ef4444',
  permission_denied: '#ef4444',
  scanning: '#f59e0b',
  connecting: '#f59e0b',
  ready: '#22c55e',
  error: '#ef4444',
};

export function HubStatusBar({
  status,
  devices,
  onScan,
  onCancelScan,
  onConnect,
  onDisconnect,
}: HubStatusBarProps) {
  const isScanning = status === 'scanning';
  const isReady = status === 'ready';
  const isConnecting = status === 'connecting';

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <View
          style={[styles.dot, { backgroundColor: STATUS_COLORS[status] }]}
        />
        <Text style={styles.statusText}>{STATUS_LABELS[status]}</Text>
      </View>

      {(isScanning || devices.length > 0) && (
        <View style={styles.devicesList}>
          {devices.length === 0 ? (
            <Text style={styles.emptyText}>Хабы не найдены</Text>
          ) : (
            devices.map(device => (
              <Pressable
                key={device.id}
                style={styles.deviceItem}
                onPress={() => onConnect(device.id)}
              >
                <Text style={styles.deviceName}>
                  {device.name ?? 'Unknown'}
                </Text>
                {isDefined(device.rssi) && (
                  <Text style={styles.deviceRssi}>{device.rssi} dBm</Text>
                )}
              </Pressable>
            ))
          )}
        </View>
      )}

      <View style={styles.buttonsRow}>
        {!isReady &&
          !isConnecting &&
          (isScanning ? (
            <Button
              title="Остановить поиск"
              variant="secondary"
              onPress={onCancelScan}
              style={styles.button}
            />
          ) : (
            <Button title="Найти хаб" onPress={onScan} style={styles.button} />
          ))}
        {isReady && (
          <Button
            title="Отключиться"
            variant="danger"
            onPress={onDisconnect}
            style={styles.button}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    margin: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  devicesList: {
    marginBottom: 12,
  },
  emptyText: {
    color: '#94a3b8',
    fontSize: 14,
    marginBottom: 8,
  },
  deviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#334155',
    borderRadius: 8,
    marginBottom: 6,
  },
  deviceName: {
    color: '#ffffff',
    fontSize: 14,
  },
  deviceRssi: {
    color: '#94a3b8',
    fontSize: 12,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
  },
});
