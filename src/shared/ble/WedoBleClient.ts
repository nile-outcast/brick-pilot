import { Platform } from 'react-native'
import type { Characteristic, Device } from 'react-native-ble-plx'
import { BleManager, ConnectionPriority, State } from 'react-native-ble-plx'
import type { Nullable } from 'typescript-extended-types'
import { isDefined, isNullish } from 'typescript-extended-types'

import { SCAN_TIMEOUT } from '@/shared/config/constants'
import type { PortEvent } from '@/shared/lpf2/portType'
import { parsePortTypeEvent } from '@/shared/lpf2/portType'
import {
  BATTERY_SERVICE,
  buildMotorCommand,
  CHAR_BATTERY_LEVEL,
  CHAR_OUTPUT_COMMAND,
  CHAR_PORT_TYPE,
  CHAR_SENSOR_VALUE,
  CONTROLLER_SERVICE,
  fromBase64,
  isLikelyHubName,
  parseBatteryLevel,
  toBase64,
  WEDO_SERVICE,
} from '@/shared/lpf2/protocol'

import {
  resetHubStore,
  setHubBatteryLevel,
  setHubDevices,
  setHubMotorPorts,
  setHubStatus,
  useHubStore,
} from './hubStore'
import type { HubDevice } from './types'

/**
 * WedoBleClient - singleton BLE transport for LPF2/WeDo 2.0 hub.
 * Handles scanning, connection, port detection, and motor command writing.
 * Writes state into hubStore; motor ramp/reverse/heartbeat logic lives in MotorService.
 */
class WedoBleClient {
  private bleManager: BleManager
  private device: Nullable<Device> = null
  private outputCharacteristic: Nullable<Characteristic> = null
  private motorPorts: Set<number> = new Set()
  private scanTimeout: Nullable<ReturnType<typeof setTimeout>> = null

  constructor() {
    this.bleManager = new BleManager()
    this.setupStateListener()
  }

  /**
   * Initialize the client and check Bluetooth state.
   */
  async initialize(): Promise<void> {
    const state = await this.bleManager.state()

    if (state !== State.PoweredOn) {
      setHubStatus('bluetooth_off')
    }
  }

  /**
   * Set up Bluetooth state change listener.
   */
  private setupStateListener(): void {
    this.bleManager.onStateChange(state => {
      const status = useHubStore.getState().status

      if (state === State.PoweredOn && status === 'bluetooth_off') {
        setHubStatus('idle')
      } else if (state !== State.PoweredOn) {
        setHubStatus('bluetooth_off')
        this.cleanup()
      }
    }, true)
  }

  isReady(): boolean {
    return useHubStore.getState().status === 'ready' && isDefined(this.device)
  }

  /**
   * Start scanning for LPF2/WeDo hubs.
   */
  async startScan(): Promise<void> {
    if (useHubStore.getState().status === 'scanning') {
      return
    }

    setHubStatus('scanning')
    setHubDevices([])

    await this.bleManager.startDeviceScan(
      null, // Scan all devices, filter by name locally
      { allowDuplicates: false },
      (error, device) => {
        if (error) {
          console.error('[WedoBleClient] Scan error:', error)
          this.stopScan()
          setHubStatus('error')

          return
        }

        if (isNullish(device)) {
          return
        }

        const name = device.localName ?? device.name

        if (!isLikelyHubName(name)) {
          return
        }

        const devices = useHubStore.getState().devices

        if (devices.some(d => d.id === device.id)) {
          return
        }

        const hubDevice: HubDevice = {
          id: device.id,
          name,
          rssi: device.rssi,
        }
        setHubDevices([...devices, hubDevice])
      },
    )

    this.scanTimeout = setTimeout(() => {
      this.stopScan()

      if (useHubStore.getState().devices.length === 0) {
        setHubStatus('idle')
      }
    }, SCAN_TIMEOUT)
  }

  /**
   * Stop scanning.
   */
  stopScan(): void {
    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout)
      this.scanTimeout = null
    }

    this.bleManager.stopDeviceScan()

    if (useHubStore.getState().status === 'scanning') {
      setHubStatus('idle')
    }
  }

  /**
   * Connect to a specific device.
   */
  async connect(deviceId: string): Promise<void> {
    this.stopScan()
    setHubDevices([])
    setHubStatus('connecting')

    try {
      const device = await this.bleManager.connectToDevice(deviceId, {
        timeout: 10000,
      })

      this.device = device

      await device.discoverAllServicesAndCharacteristics()

      // High connection priority on Android for better throughput
      if (Platform.OS === 'android') {
        try {
          await device.requestConnectionPriority(ConnectionPriority.High)
        } catch (e) {
          console.warn(
            '[WedoBleClient] Failed to request high connection priority:',
            e,
          )
        }
      }

      const characteristics = await device.characteristicsForService(
        WEDO_SERVICE,
      )
      this.outputCharacteristic =
        characteristics.find(c => c.uuid === CHAR_OUTPUT_COMMAND) ?? null

      if (isNullish(this.outputCharacteristic)) {
        throw new Error('Output characteristic not found')
      }

      await this.subscribeToPortType()
      await this.subscribeToSensorValue()
      await this.readBatteryLevel()

      device.onDisconnected(() => {
        this.handleDisconnect()
      })

      setHubStatus('ready')

      // Safety: send stop right after connecting
      await this.writeMotorPower(0)
    } catch (error) {
      console.error('[WedoBleClient] Connection error:', error)
      this.cleanup()
      setHubStatus('error')

      throw error
    }
  }

  /**
   * Subscribe to Port Type characteristic for auto-detection.
   */
  private async subscribeToPortType(): Promise<void> {
    if (isNullish(this.device)) {
      return
    }

    try {
      const characteristics = await this.device.characteristicsForService(
        CONTROLLER_SERVICE,
      )
      const portTypeChar = characteristics.find(c => c.uuid === CHAR_PORT_TYPE)

      if (isDefined(portTypeChar)) {
        this.bleManager.monitorCharacteristicForDevice(
          this.device.id,
          CONTROLLER_SERVICE,
          CHAR_PORT_TYPE,
          (error, characteristic) => {
            if (error || !characteristic?.value) {
              return
            }

            const bytes = fromBase64(characteristic.value)
            const event = parsePortTypeEvent(bytes)

            if (event) {
              this.handlePortEvent(event)
            }
          },
        )
      }
    } catch (e) {
      console.warn('[WedoBleClient] Failed to subscribe to Port Type:', e)
    }
  }

  /**
   * Subscribe to Sensor Value characteristic.
   */
  private async subscribeToSensorValue(): Promise<void> {
    if (isNullish(this.device)) {
      return
    }

    try {
      const characteristics = await this.device.characteristicsForService(
        WEDO_SERVICE,
      )
      const sensorChar = characteristics.find(c => c.uuid === CHAR_SENSOR_VALUE)

      if (isDefined(sensorChar)) {
        this.bleManager.monitorCharacteristicForDevice(
          this.device.id,
          WEDO_SERVICE,
          CHAR_SENSOR_VALUE,
          (error, characteristic) => {
            if (error || !characteristic?.value) {
              return
            }
            // Sensor data handling can be added here if needed
          },
        )
      }
    } catch (e) {
      console.warn('[WedoBleClient] Failed to subscribe to Sensor Value:', e)
    }
  }

  /**
   * Read hub battery level from the standard GATT Battery Level characteristic.
   * Silently ignored when the hub does not expose it.
   */
  private async readBatteryLevel(): Promise<void> {
    if (isNullish(this.device)) {
      return
    }

    try {
      const characteristic = await this.device.readCharacteristicForService(
        BATTERY_SERVICE,
        CHAR_BATTERY_LEVEL,
      )
      const value = characteristic.value
      setHubBatteryLevel(isNullish(value) ? null : parseBatteryLevel(value))
    } catch (e) {
      console.warn('[WedoBleClient] Failed to read battery level:', e)
      setHubBatteryLevel(null)
    }
  }

  /**
   * Handle Port Type event.
   */
  private handlePortEvent(event: PortEvent): void {
    if (event.attached && event.deviceType === 'motor') {
      this.motorPorts.add(event.port)
    } else if (!event.attached) {
      this.motorPorts.delete(event.port)
    }

    setHubMotorPorts(Array.from(this.motorPorts).sort((a, b) => a - b))
  }

  /**
   * Handle disconnection.
   */
  private handleDisconnect(): void {
    this.cleanup()
    setHubStatus('idle')
  }

  /**
   * Clean up resources.
   */
  private cleanup(): void {
    this.device = null
    this.outputCharacteristic = null
    this.motorPorts.clear()
    setHubMotorPorts([])
    setHubBatteryLevel(null)
  }

  /**
   * Disconnect from the device.
   */
  async disconnect(): Promise<void> {
    if (isDefined(this.device)) {
      try {
        await this.writeMotorPower(0)
        await this.device.cancelConnection()
      } catch {
        // Ignore errors during disconnect
      }
    }

    this.cleanup()
    setHubStatus('idle')
  }

  /**
   * Send motor command to all detected motor ports.
   * Returns true if the command was written successfully.
   */
  async sendMotorCommand(power: number): Promise<boolean> {
    if (!this.isReady()) {
      return false
    }

    return this.writeMotorPower(power)
  }

  /**
   * Write motor power without checking connection status
   * (used during connect for the initial stop and during disconnect).
   */
  private async writeMotorPower(power: number): Promise<boolean> {
    if (isNullish(this.device)) {
      return false
    }

    try {
      const ports = Array.from(this.motorPorts)
      // If no motor ports detected yet, fall back to default port 1
      const targetPorts = ports.length > 0 ? ports : [1]

      for (const port of targetPorts) {
        const command = buildMotorCommand(power, port)
        const base64 = toBase64(command)

        await this.bleManager.writeCharacteristicWithResponseForDevice(
          this.device.id,
          WEDO_SERVICE,
          CHAR_OUTPUT_COMMAND,
          base64,
        )
      }

      return true
    } catch (error) {
      console.error('[WedoBleClient] Write error:', error)

      return false
    }
  }

  /**
   * Destroy the client and clean up all resources.
   */
  destroy(): void {
    this.cleanup()
    resetHubStore()
    this.bleManager.destroy()
  }
}

// Singleton instance
let instance: Nullable<WedoBleClient> = null

/**
 * Get the singleton WedoBleClient instance.
 */
export function getWedoClient(): WedoBleClient {
  if (isNullish(instance)) {
    instance = new WedoBleClient()
  }

  return instance
}

export { WedoBleClient }
