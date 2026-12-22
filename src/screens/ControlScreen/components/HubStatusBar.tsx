import { hubActions, useHubStore } from '@/features/hub-connection';
import type { HubStatus } from '@/shared/ble/types';
import { Button } from '@/shared/ui/Button';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

const STATUS_LABELS: Record<HubStatus, string> = {
  idle: 'Не подключено',
  bluetooth_off: 'Bluetooth выключен',
  permission_denied: 'Нет разрешений',
  scanning: 'Не подключено',
  connecting: 'Подключение...',
  ready: 'Подключено',
  error: 'Ошибка',
};

const STATUS_COLORS: Record<HubStatus, string> = {
  idle: '#94a3b8',
  bluetooth_off: '#ef4444',
  permission_denied: '#ef4444',
  scanning: '#94a3b8',
  connecting: '#f59e0b',
  ready: '#22c55e',
  error: '#ef4444',
};

export function HubStatusBar() {
  const status = useHubStore(state => state.status);
  const isReady = status === 'ready';

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <View style={styles.statusLabel}>
          <View
            style={[styles.dot, { backgroundColor: STATUS_COLORS[status] }]}
          />
          <Text style={styles.statusText}>{STATUS_LABELS[status]}</Text>
        </View>
        {isReady && (
          <Button
            style={styles.button}
            textStyle={styles.buttonText}
            title="Отключиться"
            variant="danger"
            onPress={hubActions.disconnect}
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
    justifyContent: 'space-between',
    gap: 8,
  },
  statusLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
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
  button: {
    paddingVertical: 6,
    marginVertical: -6,
  },
  buttonText: {
    fontSize: 14,
  },
});
