import { setHubStatus } from '@/shared/ble/hubStore';
import { ensureBlePermissions } from '@/shared/ble/permissions';
import { getWedoClient } from '@/shared/ble/WedoBleClient';

/**
 * Hub connection actions: thin wrappers over WedoBleClient.
 * Permission checks live here so the client stays transport-only.
 */
export const hubActions = {
  /**
   * Check Bluetooth state once on mount.
   */
  initialize(): void {
    getWedoClient()
      .initialize()
      .catch(() => {
        // Status already set inside client
      });
  },

  /**
   * Request permissions and start scanning for hubs.
   */
  async scan(): Promise<void> {
    if (!(await ensureBlePermissions())) {
      setHubStatus('permission_denied');
      return;
    }
    await getWedoClient().startScan();
  },

  /**
   * Stop scanning.
   */
  cancelScan(): void {
    getWedoClient().stopScan();
  },

  /**
   * Request permissions and connect to a hub by device id.
   */
  async connect(deviceId: string): Promise<void> {
    if (!(await ensureBlePermissions())) {
      setHubStatus('permission_denied');
      return;
    }
    try {
      await getWedoClient().connect(deviceId);
    } catch {
      // Status already set to 'error' inside client
    }
  },

  /**
   * Disconnect from the hub.
   */
  async disconnect(): Promise<void> {
    await getWedoClient().disconnect();
  },
};
