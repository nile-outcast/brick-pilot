export type { PortDeviceType, PortEvent } from './portType'
export { parsePortTypeEvent } from './portType'
export {
  BATTERY_SERVICE,
  CHAR_BATTERY_LEVEL,
  CHAR_BUTTON,
  CHAR_OUTPUT_COMMAND,
  CHAR_PORT_TYPE,
  CHAR_SENSOR_VALUE,
  CONTROLLER_SERVICE,
  MOTOR_PORT,
  WEDO_SERVICE,
  buildMotorCommand,
  clampPower,
  fromBase64,
  isLikelyHubName,
  parseBatteryLevel,
  toBase64,
} from './protocol'
