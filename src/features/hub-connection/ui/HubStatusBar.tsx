import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { isDefined } from 'typescript-extended-types'

import type { HubStatus } from '@/entities/hub'
import { useHubStore } from '@/entities/hub'
import { colors, radii, spacing, typography } from '@/shared/theme'
import { BatteryIndicator, IconButton } from '@/shared/ui'
import { CloseIcon } from '@/shared/ui/icons'

import { hubActions } from '../model/hubActions'

const STATUS_LABELS: Record<HubStatus, string> = {
  idle: 'Не подключено',
  bluetooth_off: 'Bluetooth выключен',
  permission_denied: 'Нет разрешений',
  scanning: 'Не подключено',
  connecting: 'Подключение...',
  ready: 'Подключено',
  error: 'Ошибка',
}

const STATUS_COLORS: Record<HubStatus, string> = {
  idle: colors.textMuted,
  bluetooth_off: colors.danger,
  permission_denied: colors.danger,
  scanning: colors.textMuted,
  connecting: colors.warning,
  ready: colors.success,
  error: colors.danger,
}

export function HubStatusBar() {
  const status = useHubStore(state => state.status)
  const batteryLevel = useHubStore(state => state.batteryLevel)
  const isReady = status === 'ready'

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
            <IconButton
              icon={CloseIcon}
              size={16}
              variant="danger"
              color={colors.textOnAccent}
              accessibilityLabel="Отключить хаб"
              onPress={hubActions.disconnect}
              style={styles.disconnectButton}
            />
          </View>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    margin: spacing.lg,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  statusLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  dot: {
    marginRight: spacing.sm,
    width: 10,
    height: 10,
    borderRadius: radii.full,
  },
  statusText: {
    ...typography.bodyStrong,
    color: colors.textStrong,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  disconnectButton: {
    marginBlock: -spacing.md,
  },
})
