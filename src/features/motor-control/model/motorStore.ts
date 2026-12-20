import { DEFAULT_POWER } from '@/shared/config/constants';
import { create } from 'zustand';
import type { MotorDirection } from './MotorController';

/**
 * Motor control state visible to the UI.
 */
export interface MotorState {
  /** Power from slider (0-100) */
  power: number;
  /** Current direction */
  direction: MotorDirection;
}

/**
 * Single source of truth for motor state.
 * Written by MotorService (outside React), read via useMotorStore selectors.
 */
export const useMotorStore = create<MotorState>(() => ({
  power: DEFAULT_POWER,
  direction: 'stopped',
}));

/**
 * Update slider power.
 */
export const setMotorPower = (power: number): void => {
  useMotorStore.setState(prev => (prev.power === power ? prev : { power }));
};

/**
 * Update motor direction.
 */
export const setMotorDirection = (direction: MotorDirection): void => {
  useMotorStore.setState(prev =>
    prev.direction === direction ? prev : { direction },
  );
};
