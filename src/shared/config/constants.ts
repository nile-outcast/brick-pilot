/**
 * Motor control timing constants.
 */

/** Tick interval in milliseconds (max 20 commands/second) */
export const TICK_INTERVAL = 50;

/** Heartbeat interval in milliseconds (repeat current power while motor is running) */
export const HEARTBEAT_INTERVAL = 250;

/** Reverse pause duration in milliseconds (pause before direction change) */
export const REVERSE_PAUSE = 250;

/** Ramp step size (power increment per tick) */
export const RAMP_STEP = 25;

/** Default power for button press */
export const DEFAULT_POWER = 80;

/** Minimum power of the motor (slider, buttons and joystick) */
export const MIN_POWER = 20;

/** Maximum power */
export const MAX_POWER = 100;

/** Power step used by the slider and the joystick */
export const POWER_STEP = 5;

/** Joystick dead zone in percent of the half range */
export const JOYSTICK_DEAD_ZONE = 5;

/** Scan timeout in milliseconds */
export const SCAN_TIMEOUT = 12000;
