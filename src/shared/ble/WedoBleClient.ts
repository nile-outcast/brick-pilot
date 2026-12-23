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

import type {
  BleDevice,
  BleListener,
  BleScanOptions,
  BleSendOptions,
  BleState,
  BleStatus,
  BleWriteType,
} from './types'

/** Default scan options: filter by known hub name patterns. */
const DEFAULT_SCAN_OPTIONS: BleScanOptions = { filter: 'hubName' }

/** Default write options for motor commands. */
const DEFAULT_SEND_OPTIONS: BleSendOptions = {
  writeType: 'withResponse',
  port: null,
}

/** Safety stop is always written with response, regardless of user settings. */
const SAFETY_WRITE_TYPE: BleWriteType = 'withResponse'

/**
 * WedoBleClient - singleton BLE transport for LPF2/WeDo 2.0 hub.
 * Handles scanning, connection, port detection, and motor command writing.
 * Knows nothing about the domain: exposes a state snapshot and change
 * notifications through subscribe(); the hub-connection feature maps it to
 * HubStatus and writes into hubStore. Motor ramp/reverse/heartbeat logic lives
 * in MotorService.
 */
class WedoBleClient {
  private bleManager: BleManager
  private device: Nullable<Device> = null
  private outputCharacteristic: Nullable<Characteristic> = null
  private motorPorts: Set<number> = new Set()
  private scanTimeout: Nullable<ReturnType<typeof setTimeout>> = null

  private status: BleStatus = 'idle'
  private devices: Array<BleDevice> = []
  private batteryLevel: Nullable<number> = null
  private listeners: Set<BleListener> = new Set()

  constructor() {
    this.bleManager = new BleManager()
    this.setupStateListener()
  }

  /**
   * Current transport state snapshot.
   */
  getState(): BleState {
    return {
      status: this.status,
      devices: this.devices,
      motorPorts: Array.from(this.motorPorts).sort((a, b) => a - b),
      batteryLevel: this.batteryLevel,
    }
  }

  /**
   * Subscribe to transport state changes. The listener is called immediately
   * with the current snapshot and then on every change.
   */
  subscribe(listener: BleListener): () => void {
    this.listeners.add(listener)
    listener(this.getState())

    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Initialize the client and check Bluetooth state.
   */
  async initialize(): Promise<void> {
    const state = await this.bleManager.state()

    if (state !== State.PoweredOn) {
      this.setStatus('bluetooth_off')
    }
  }

  /**
   * Set up Bluetooth state change listener.
   */
  private setupStateListener(): void {
    this.bleManager.onStateChange(state => {
      if (state === State.PoweredOn && this.status === 'bluetooth_off') {
        this.setStatus('idle')
      } else if (state !== State.PoweredOn) {
        this.setStatus('bluetooth_off')
        this.cleanup()
      }
    }, true)
  }

  isReady(): boolean {
    return this.status === 'ready' && isDefined(this.device)
  }

  /**
   * Start scanning for LPF2/WeDo hubs.
   */
  async startScan(
    options: BleScanOptions = DEFAULT_SCAN_OPTIONS,
  ): Promise<void> {
    if (this.status === 'scanning') {
      return
    }

    this.setStatus('scanning')
    this.setDevices([])

    await this.bleManager.startDeviceScan(
      null, // Scan all devices, filter locally
      { allowDuplicates: false },
      (error, device) => {
        if (error) {
          console.error('[WedoBleClient] Scan error:', error)
          this.stopScan()
          this.setStatus('error')

          return
        }

        if (isNullish(device)) {
          return
        }

        const name = device.localName ?? device.name

        if (options.filter === 'hubName' && !isLikelyHubName(name)) {
          return
        }

        if (this.devices.some(d => d.id === device.id)) {
          return
        }

        this.setDevices([
          ...this.devices,
          { id: device.id, name, rssi: device.rssi },
        ])
      },
    )

    this.scanTimeout = setTimeout(() => {
      this.stopScan()

      if (this.devices.length === 0) {
        this.setStatus('idle')
      }
    }, SCAN_TIMEOUT)
  }

  /**
   * Stop scanning.
   */
  stopScan(): void {
    if (isDefined(this.scanTimeout)) {
      clearTimeout(this.scanTimeout)
      this.scanTimeout = null
    }

    this.bleManager.stopDeviceScan()

    if (this.status === 'scanning') {
      this.setStatus('idle')
    }
  }

  /**
   * Connect to a specific device.
   */
  async connect(deviceId: string): Promise<void> {
    this.stopScan()
    this.setDevices([])
    this.setStatus('connecting')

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

      this.setStatus('ready')

      // Safety: send stop right after connecting
      await this.writeMotorPower(0, SAFETY_WRITE_TYPE, null)
    } catch (error) {
      console.error('[WedoBleClient] Connection error:', error)
      this.cleanup()
      this.setStatus('error')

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
      this.setBatteryLevel(isNullish(value) ? null : parseBatteryLevel(value))
    } catch (e) {
      console.warn('[WedoBleClient] Failed to read battery level:', e)
      this.setBatteryLevel(null)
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

    this.emit()
  }

  /**
   * Handle disconnection.
   */
  private handleDisconnect(): void {
    this.cleanup()
    this.setStatus('idle')
  }

  /**
   * Clean up resources.
   */
  private cleanup(): void {
    this.device = null
    this.outputCharacteristic = null
    this.motorPorts.clear()
    this.batteryLevel = null

    this.emit()
  }

  /**
   * Disconnect from the device.
   */
  async disconnect(): Promise<void> {
    if (isDefined(this.device)) {
      try {
        await this.writeMotorPower(0, SAFETY_WRITE_TYPE, null)
        await this.device.cancelConnection()
      } catch {
        // Ignore errors during disconnect
      }
    }

    this.cleanup()
    this.setStatus('idle')
  }

  /**
   * Send motor command.
   * Returns true if the command was written successfully.
   */
  async sendMotorCommand(
    power: number,
    options: BleSendOptions = DEFAULT_SEND_OPTIONS,
  ): Promise<boolean> {
    if (!this.isReady()) {
      return false
    }

    return this.writeMotorPower(power, options.writeType, options.port)
  }

  /**
   * Write motor power without checking connection status
   * (used during connect for the initial stop and during disconnect).
   */
  private async writeMotorPower(
    power: number,
    writeType: BleWriteType,
    port: Nullable<number>,
  ): Promise<boolean> {
    const device = this.device

    if (isNullish(device)) {
      return false
    }

    try {
      const detectedPorts = Array.from(this.motorPorts)
      // Explicit port wins; otherwise all detected motor ports, falling back to port 1
      let targetPorts: Array<number>

      if (isDefined(port)) {
        targetPorts = [port]
      } else if (detectedPorts.length > 0) {
        targetPorts = detectedPorts
      } else {
        targetPorts = [1]
      }

      for (const targetPort of targetPorts) {
        const command = buildMotorCommand(power, targetPort)
        const base64 = toBase64(command)

        if (writeType === 'withoutResponse') {
          await this.bleManager.writeCharacteristicWithoutResponseForDevice(
            device.id,
            WEDO_SERVICE,
            CHAR_OUTPUT_COMMAND,
            base64,
          )
        } else {
          await this.bleManager.writeCharacteristicWithResponseForDevice(
            device.id,
            WEDO_SERVICE,
            CHAR_OUTPUT_COMMAND,
            base64,
          )
        }
      }

      return true
    } catch (error) {
      console.error('[WedoBleClient] Write error:', error)

      return false
    }
  }

  private setStatus(status: BleStatus): void {
    if (this.status === status) {
      return
    }

    this.status = status
    this.emit()
  }

  private setDevices(devices: Array<BleDevice>): void {
    this.devices = devices
    this.emit()
  }

  private setBatteryLevel(level: Nullable<number>): void {
    if (Object.is(this.batteryLevel, level)) {
      return
    }

    this.batteryLevel = level
    this.emit()
  }

  private emit(): void {
    if (this.listeners.size === 0) {
      return
    }

    const state = this.getState()

    this.listeners.forEach(listener => listener(state))
  }

  /**
   * Destroy the client and clean up all resources.
   */
  destroy(): void {
    this.cleanup()
    this.listeners.clear()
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
