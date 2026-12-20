import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { getWedoClient } from '../../../shared/ble/WedoBleClient';
import {
  DEFAULT_POWER,
  HEARTBEAT_INTERVAL,
  TICK_INTERVAL,
} from '../../../shared/config/constants';
import { MotorController, MotorDirection } from './MotorController';

export interface UseMotorControlResult {
  /** Current power set by slider (0-100) */
  power: number;
  /** Update power from slider */
  setPower: (power: number) => void;
  /** Current direction */
  direction: MotorDirection;
  /** Start moving forward (press and hold) */
  startForward: () => void;
  /** Start moving backward (press and hold) */
  startBackward: () => void;
  /** Stop immediately (release) */
  stop: () => void;
}

/**
 * Hook that runs the motor control loop:
 * - ticks every 50ms to ramp power and send commands
 * - heartbeat every 250ms to keep motor running
 * - stops motor on app background or disconnect
 */
export function useMotorControl(isReady: boolean): UseMotorControlResult {
  const [power, setPowerState] = useState(DEFAULT_POWER);
  const [direction, setDirectionState] = useState<MotorDirection>('stopped');

  const controllerRef = useRef(new MotorController());
  const powerRef = useRef(DEFAULT_POWER);
  const directionRef = useRef<MotorDirection>('stopped');
  const client = getWedoClient();

  // Keep refs in sync for use inside intervals
  const updateDirection = useCallback((d: MotorDirection) => {
    directionRef.current = d;
    setDirectionState(d);
  }, []);

  /**
   * Update slider power. If motor is running, applies immediately.
   */
  const setPower = useCallback((newPower: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(newPower)));
    powerRef.current = clamped;
    setPowerState(clamped);

    if (directionRef.current !== 'stopped') {
      controllerRef.current.setDirection(
        directionRef.current,
        clamped,
        Date.now(),
      );
    }
  }, []);

  const startForward = useCallback(() => {
    if (!client.isReady()) return;
    controllerRef.current.setDirection('forward', powerRef.current, Date.now());
    updateDirection('forward');
  }, [client, updateDirection]);

  const startBackward = useCallback(() => {
    if (!client.isReady()) return;
    controllerRef.current.setDirection(
      'backward',
      powerRef.current,
      Date.now(),
    );
    updateDirection('backward');
  }, [client, updateDirection]);

  const stop = useCallback(() => {
    controllerRef.current.setDirection('stopped', 0, Date.now());
    updateDirection('stopped');

    // Send stop immediately; mark as sent only if it actually went out
    client.sendMotorCommand(0).then(sent => {
      if (sent) {
        controllerRef.current.markSent(0);
      }
    });
  }, [client, updateDirection]);

  // Reset controller when hub becomes not ready (disconnect)
  useEffect(() => {
    if (!isReady) {
      controllerRef.current.reset();
      updateDirection('stopped');
    }
  }, [isReady, updateDirection]);

  // Main control loop: tick every 50ms
  useEffect(() => {
    if (!isReady) return;

    const interval = setInterval(() => {
      if (client.isBusy()) return;

      const cmd = controllerRef.current.tick(Date.now());
      if (cmd !== null) {
        client.sendMotorCommand(cmd);
      }
    }, TICK_INTERVAL);

    return () => clearInterval(interval);
  }, [isReady, client]);

  // Heartbeat: repeat current power while motor is running
  useEffect(() => {
    if (!isReady) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const controller = controllerRef.current;

      if (controller.isRunning() && !controller.isReversePaused(now)) {
        if (!client.isBusy()) {
          client.sendMotorCommand(controller.getSignedPower());
        }
      }
    }, HEARTBEAT_INTERVAL);

    return () => clearInterval(interval);
  }, [isReady, client]);

  // Stop motor when app goes to background
  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState !== 'active') {
          stop();
        }
      },
    );

    return () => subscription.remove();
  }, [stop]);

  return {
    power,
    setPower,
    direction,
    startForward,
    startBackward,
    stop,
  };
}
