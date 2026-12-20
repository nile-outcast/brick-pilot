import { useCallback, useEffect, useState } from 'react';
import { getWedoClient } from '../../../shared/ble/WedoBleClient';
import { ensureBlePermissions } from '../../../shared/ble/permissions';
import { HubDevice, HubStatus } from '../../../shared/ble/types';

export interface UseHubConnectionResult {
  /** Current connection status */
  status: HubStatus;
  /** Discovered hubs */
  devices: HubDevice[];
  /** Detected motor ports */
  motorPorts: number[];
  /** Start scanning for hubs (requests permissions first) */
  scan: () => Promise<void>;
  /** Stop scanning */
  cancelScan: () => void;
  /** Connect to a hub by device id */
  connect: (deviceId: string) => Promise<void>;
  /** Disconnect from the hub */
  disconnect: () => Promise<void>;
}

/**
 * Hook for managing hub connection: status, discovered devices, motor ports.
 */
export function useHubConnection(): UseHubConnectionResult {
  const client = getWedoClient();

  const [status, setStatus] = useState<HubStatus>(client.getStatus());
  const [devices, setDevices] = useState<HubDevice[]>(client.getDevices());
  const [motorPorts, setMotorPorts] = useState<number[]>(
    client.getMotorPorts(),
  );

  useEffect(() => {
    client.setStatusCallback(setStatus);
    client.setDevicesCallback(setDevices);
    client.setMotorPortsCallback(setMotorPorts);

    client.initialize();

    return () => {
      client.setStatusCallback(() => {});
      client.setDevicesCallback(() => {});
      client.setMotorPortsCallback(() => {});
    };
  }, [client]);

  const scan = useCallback(async () => {
    const granted = await ensureBlePermissions();
    if (!granted) {
      client.markPermissionDenied();
      return;
    }
    await client.startScan();
  }, [client]);

  const cancelScan = useCallback(() => {
    client.stopScan();
  }, [client]);

  const connect = useCallback(
    async (deviceId: string) => {
      const granted = await ensureBlePermissions();
      if (!granted) {
        client.markPermissionDenied();
        return;
      }
      try {
        await client.connect(deviceId);
      } catch {
        // Status already set to 'error' inside client
      }
    },
    [client],
  );

  const disconnect = useCallback(async () => {
    await client.disconnect();
  }, [client]);

  return {
    status,
    devices,
    motorPorts,
    scan,
    cancelScan,
    connect,
    disconnect,
  };
}
