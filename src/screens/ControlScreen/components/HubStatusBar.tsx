import { hubActions, useHubStore } from '@/features/hub-connection';
import type { HubStatus } from '@/shared/ble/types';
import { BatteryIndicator } from '@/shared/ui/BatteryIndicator';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { isDefined } from 'typescript-extended-types';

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
  const batteryLevel = useHubStore(state => state.batteryLevel);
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
          <View style={styles.actions}>
            {isDefined(batteryLevel) && (
              <BatteryIndicator level={batteryLevel} />
            )}
            <Pressable
              style={({ pressed }) => [
                styles.disconnectButton,
                pressed && styles.disconnectButtonPressed,
              ]}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Отключить хаб"
              onPress={hubActions.disconnect}
            >
              <Text style={styles.disconnectIcon}>✕</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    margin: 16,
    padding: 16,
    backgroundColor: '#1e293b',
    borderRadius: 12,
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
    marginRight: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  disconnectButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBlock: -6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#dc2626',
  },
  disconnectButtonPressed: {
    backgroundColor: '#b91c1c',
  },
  disconnectIcon: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
  },
});
