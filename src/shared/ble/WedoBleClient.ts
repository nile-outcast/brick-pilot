import { Platform } from 'react-native';
import {
  BleManager,
  Characteristic,
  ConnectionPriority,
  Device,
  State,
} from 'react-native-ble-plx';
import { parsePortTypeEvent, PortEvent } from '../lpf2/portType';
import {
  buildMotorCommand,
  CHAR_OUTPUT_COMMAND,
  CHAR_PORT_TYPE,
  CHAR_SENSOR_VALUE,
  CONTROLLER_SERVICE,
  fromBase64,
  isLikelyHubName,
  toBase64,
  WEDO_SERVICE,
} from '../lpf2/protocol';
import { HubDevice, HubStatus } from './types';

/** Scan timeout in milliseconds */
const SCAN_TIMEOUT = 12000;

/**
 * WedoBleClient - singleton BLE transport for LPF2/WeDo 2.0 hub.
 * Handles scanning, connection, port detection, and motor command writing.
 * Motor ramp/reverse/heartbeat logic lives in MotorController (features/motor-control).
 */
class WedoBleClient {
  private bleManager: BleManager;
  private device: Device | null = null;
  private outputCharacteristic: Characteristic | null = null;
  private status: HubStatus = 'idle';
  private devices: HubDevice[] = [];
  private motorPorts: Set<number> = new Set();
  private scanTimeout: ReturnType<typeof setTimeout> | null = null;
  private busy = false;

  // Callbacks
  private onStatusChange?: (status: HubStatus) => void;
  private onDevicesChange?: (devices: HubDevice[]) => void;
  private onMotorPortsChange?: (ports: number[]) => void;
  private onDisconnect?: () => void;

  constructor() {
    this.bleManager = new BleManager();
    this.setupStateListener();
  }

  /**
   * Initialize the client and check Bluetooth state.
   */
  async initialize(): Promise<void> {
    const state = await this.bleManager.state();
    if (state !== State.PoweredOn) {
      this.setStatus('bluetooth_off');
    }
  }

  /**
   * Set up Bluetooth state change listener.
   */
  private setupStateListener(): void {
    this.bleManager.onStateChange(state => {
      if (state === State.PoweredOn && this.status === 'bluetooth_off') {
        this.setStatus('idle');
      } else if (state !== State.PoweredOn) {
        this.setStatus('bluetooth_off');
        this.cleanup();
      }
    }, true);
  }

  /**
   * Set status and notify listeners.
   */
  private setStatus(status: HubStatus): void {
    this.status = status;
    this.onStatusChange?.(status);
  }

  setStatusCallback(callback: (status: HubStatus) => void): void {
    this.onStatusChange = callback;
  }

  setDevicesCallback(callback: (devices: HubDevice[]) => void): void {
    this.onDevicesChange = callback;
  }

  setMotorPortsCallback(callback: (ports: number[]) => void): void {
    this.onMotorPortsChange = callback;
  }

  setDisconnectCallback(callback: () => void): void {
    this.onDisconnect = callback;
  }

  getStatus(): HubStatus {
    return this.status;
  }

  /**
   * Mark permission denied (called by hook when runtime permission is refused).
   */
  markPermissionDenied(): void {
    this.setStatus('permission_denied');
  }

  getDevices(): HubDevice[] {
    return this.devices;
  }

  getMotorPorts(): number[] {
    return Array.from(this.motorPorts);
  }

  isReady(): boolean {
    return this.status === 'ready' && this.device !== null;
  }

  isBusy(): boolean {
    return this.busy;
  }

  /**
   * Start scanning for LPF2/WeDo hubs.
   */
  async startScan(): Promise<void> {
    if (this.status === 'scanning') return;

    this.setStatus('scanning');
    this.devices = [];
    this.onDevicesChange?.(this.devices);

    this.bleManager.startDeviceScan(
      null, // Scan all devices, filter by name locally
      { allowDuplicates: false },
      (error, device) => {
        if (error) {
          console.error('[WedoBleClient] Scan error:', error);
          this.stopScan();
          this.setStatus('error');
          return;
        }

        if (device) {
          const name = device?.localName ?? device?.name;

          if (isLikelyHubName(name)) {
            const hubDevice: HubDevice = {
              id: device.id,
              name,
              rssi: device.rssi,
            };

            if (!this.devices.find(d => d.id === device.id)) {
              this.devices = [...this.devices, hubDevice];
              this.onDevicesChange?.(this.devices);
            }
          }
        }
      },
    );

    this.scanTimeout = setTimeout(() => {
      this.stopScan();
      if (this.devices.length === 0) {
        this.setStatus('idle');
      }
    }, SCAN_TIMEOUT);
  }

  /**
   * Stop scanning.
   */
  stopScan(): void {
    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
      this.scanTimeout = null;
    }
    this.bleManager.stopDeviceScan();
    if (this.status === 'scanning') {
      this.setStatus('idle');
    }
  }

  /**
   * Connect to a specific device.
   */
  async connect(deviceId: string): Promise<void> {
    this.stopScan();
    this.setStatus('connecting');

    try {
      const device = await this.bleManager.connectToDevice(deviceId, {
        timeout: 10000,
      });

      this.device = device;

      await device.discoverAllServicesAndCharacteristics();

      // High connection priority on Android for better throughput
      if (Platform.OS === 'android') {
        try {
          await device.requestConnectionPriority(ConnectionPriority.High);
        } catch (e) {
          console.warn(
            '[WedoBleClient] Failed to request high connection priority:',
            e,
          );
        }
      }

      const characteristics = await device.characteristicsForService(
        WEDO_SERVICE,
      );
      this.outputCharacteristic =
        characteristics.find(c => c.uuid === CHAR_OUTPUT_COMMAND) ?? null;

      if (!this.outputCharacteristic) {
        throw new Error('Output characteristic not found');
      }

      await this.subscribeToPortType();
      await this.subscribeToSensorValue();

      device.onDisconnected(() => {
        this.handleDisconnect();
      });

      // Safety: send stop right after connecting
      await this.sendMotorCommand(0);

      this.setStatus('ready');
    } catch (error) {
      console.error('[WedoBleClient] Connection error:', error);
      this.cleanup();
      this.setStatus('error');
      throw error;
    }
  }

  /**
   * Subscribe to Port Type characteristic for auto-detection.
   */
  private async subscribeToPortType(): Promise<void> {
    if (!this.device) return;

    try {
      const characteristics = await this.device.characteristicsForService(
        CONTROLLER_SERVICE,
      );
      const portTypeChar = characteristics.find(c => c.uuid === CHAR_PORT_TYPE);

      if (portTypeChar) {
        this.bleManager.monitorCharacteristicForDevice(
          this.device.id,
          CONTROLLER_SERVICE,
          CHAR_PORT_TYPE,
          (error, characteristic) => {
            if (error || !characteristic?.value) return;

            const bytes = fromBase64(characteristic.value);
            const event = parsePortTypeEvent(bytes);

            if (event) {
              this.handlePortEvent(event);
            }
          },
        );
      }
    } catch (e) {
      console.warn('[WedoBleClient] Failed to subscribe to Port Type:', e);
    }
  }

  /**
   * Subscribe to Sensor Value characteristic.
   */
  private async subscribeToSensorValue(): Promise<void> {
    if (!this.device) return;

    try {
      const characteristics = await this.device.characteristicsForService(
        WEDO_SERVICE,
      );
      const sensorChar = characteristics.find(
        c => c.uuid === CHAR_SENSOR_VALUE,
      );

      if (sensorChar) {
        this.bleManager.monitorCharacteristicForDevice(
          this.device.id,
          WEDO_SERVICE,
          CHAR_SENSOR_VALUE,
          (error, characteristic) => {
            if (error || !characteristic?.value) return;
            // Sensor data handling can be added here if needed
          },
        );
      }
    } catch (e) {
      console.warn('[WedoBleClient] Failed to subscribe to Sensor Value:', e);
    }
  }

  /**
   * Handle Port Type event.
   */
  private handlePortEvent(event: PortEvent): void {
    if (event.attached && event.deviceType === 'motor') {
      this.motorPorts.add(event.port);
    } else if (!event.attached) {
      this.motorPorts.delete(event.port);
    }

    this.onMotorPortsChange?.(this.getMotorPorts());
  }

  /**
   * Handle disconnection.
   */
  private handleDisconnect(): void {
    this.cleanup();
    this.setStatus('idle');
    this.onDisconnect?.();
  }

  /**
   * Clean up resources.
   */
  private cleanup(): void {
    this.device = null;
    this.outputCharacteristic = null;
    this.motorPorts.clear();
    this.onMotorPortsChange?.([]);
    this.busy = false;
  }

  /**
   * Disconnect from the device.
   */
  async disconnect(): Promise<void> {
    if (this.device) {
      try {
        await this.sendMotorCommand(0);
        await this.device.cancelConnection();
      } catch {
        // Ignore errors during disconnect
      }
    }
    this.cleanup();
    this.setStatus('idle');
  }

  /**
   * Send motor command to all detected motor ports.
   * Returns true if the command was written successfully.
   */
  async sendMotorCommand(power: number): Promise<boolean> {
    if (!this.device || !this.isReady()) return false;
    if (this.busy) return false;

    this.busy = true;

    try {
      const ports = this.getMotorPorts();
      // If no motor ports detected yet, fall back to default port 1
      const targetPorts = ports.length > 0 ? ports : [1];

      for (const port of targetPorts) {
        const command = buildMotorCommand(power, port);
        const base64 = toBase64(command);

        await this.bleManager.writeCharacteristicWithResponseForDevice(
          this.device.id,
          WEDO_SERVICE,
          CHAR_OUTPUT_COMMAND,
          base64,
        );
      }

      return true;
    } catch (error) {
      console.error('[WedoBleClient] Write error:', error);
      return false;
    } finally {
      this.busy = false;
    }
  }

  /**
   * Destroy the client and clean up all resources.
   */
  destroy(): void {
    this.bleManager.destroy();
  }
}

// Singleton instance
let instance: WedoBleClient | null = null;

/**
 * Get the singleton WedoBleClient instance.
 */
export function getWedoClient(): WedoBleClient {
  if (!instance) {
    instance = new WedoBleClient();
  }
  return instance;
}

export { WedoBleClient };
