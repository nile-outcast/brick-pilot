import { create } from 'zustand'

import { DEFAULT_SETTINGS } from '@/entities/settings'

import type { MotorDirection } from './MotorController'

/**
 * Available motor control layouts.
 */
export const MOTOR_CONTROL_MODES = ['buttons', 'joystick'] as const

/**
 * Motor control layout selected on the screen.
 */
export type MotorControlMode = (typeof MOTOR_CONTROL_MODES)[number]

/**
 * Motor control state visible to the UI.
 */
export interface MotorState {
  /** Power from slider (0-100) */
  power: number
  /** Current direction */
  direction: MotorDirection
  /** Selected control layout */
  controlMode: MotorControlMode
}

/**
 * Single source of truth for motor state.
 * Written by MotorService (outside React), read via useMotorStore selectors.
 */
export const useMotorStore = create<MotorState>(() => ({
  // Placeholder until MotorService.start() applies settings.defaultPower
  power: DEFAULT_SETTINGS.defaultPower,
  direction: 'stopped',
  controlMode: 'buttons',
}))

/**
 * Update slider power.
 */
export const setMotorPower = (power: number): void => {
  useMotorStore.setState(prev => (prev.power === power ? prev : { power }))
}

/**
 * Update motor direction.
 */
export const setMotorDirection = (direction: MotorDirection): void => {
  useMotorStore.setState(prev =>
    prev.direction === direction ? prev : { direction },
  )
}

/**
 * Update the selected control layout.
 */
export const setMotorControlMode = (controlMode: MotorControlMode): void => {
  useMotorStore.setState(prev =>
    prev.controlMode === controlMode ? prev : { controlMode },
  )
}
