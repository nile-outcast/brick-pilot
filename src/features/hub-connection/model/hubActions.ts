import type { Nullable } from 'typescript-extended-types'
import { isNullish } from 'typescript-extended-types'

import {
  setHubBatteryLevel,
  setHubDevices,
  setHubMotorPorts,
  setHubStatus,
  useHubStore,
} from '@/entities/hub'
import { useSettingsStore } from '@/entities/settings'
import { getWedoClient } from '@/shared/ble/WedoBleClient'
import { ensureBlePermissions } from '@/shared/ble/permissions'
import type { BleState } from '@/shared/ble/types'

let unsubscribeBle: Nullable<() => void> = null

/**
 * Map a transport snapshot into hubStore.
 * permission_denied is owned by this feature (the client knows nothing about
 * it), so it survives until the user retries.
 */
const applyBleState = (state: BleState): void => {
  const keepPermissionDenied =
    state.status === 'idle' &&
    useHubStore.getState().status === 'permission_denied'

  if (!keepPermissionDenied) {
    setHubStatus(state.status)
  }

  setHubDevices(state.devices)
  setHubMotorPorts(state.motorPorts)
  setHubBatteryLevel(state.batteryLevel)
}

/**
 * Hub connection actions: bridge between the WedoBleClient transport and
 * hubStore. Permission checks live here so the client stays transport-only.
 */
export const hubActions = {
  /**
   * Subscribe to transport events and check the Bluetooth state once on mount.
   * Idempotent: the subscription is created only once.
   */
  initialize(): void {
    const client = getWedoClient()

    if (isNullish(unsubscribeBle)) {
      unsubscribeBle = client.subscribe(applyBleState)
    }

    client.initialize().catch(() => {
      // Status is reported through transport events
    })
  },

  /**
   * Request permissions and start scanning for hubs.
   */
  async scan(): Promise<void> {
    if (!(await ensureBlePermissions())) {
      setHubStatus('permission_denied')

      return
    }

    await getWedoClient().startScan({
      filter: useSettingsStore.getState().scanFilter,
    })
  },

  /**
   * Stop scanning.
   */
  cancelScan(): void {
    getWedoClient().stopScan()
  },

  /**
   * Request permissions and connect to a hub by device id.
   */
  async connect(deviceId: string): Promise<void> {
    if (!(await ensureBlePermissions())) {
      setHubStatus('permission_denied')

      return
    }

    try {
      await getWedoClient().connect(deviceId)
    } catch {
      // Status is reported through transport events
    }
  },

  /**
   * Disconnect from the hub.
   */
  async disconnect(): Promise<void> {
    await getWedoClient().disconnect()
  },
}
