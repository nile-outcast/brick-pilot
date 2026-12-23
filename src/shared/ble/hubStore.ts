import type { Nullable } from 'typescript-extended-types';
import { create } from 'zustand';
import type { HubDevice, HubStatus } from './types';

/**
 * Hub connection state.
 */
export interface HubState {
  status: HubStatus;
  devices: Array<HubDevice>;
  motorPorts: Array<number>;
  batteryLevel: Nullable<number>;
}

const INITIAL_STATE: HubState = {
  status: 'idle',
  devices: [],
  motorPorts: [],
  batteryLevel: null,
};

/**
 * Single source of truth for hub connection state.
 * Written by WedoBleClient (outside React), read via useHubStore selectors.
 */
export const useHubStore = create<HubState>(() => ({ ...INITIAL_STATE }));

/**
 * Update connection status. No-op when status did not change.
 */
export const setHubStatus = (status: HubStatus): void => {
  useHubStore.setState(prev => (prev.status === status ? prev : { status }));
};

/**
 * Replace the discovered devices list. Callers must pass a new array.
 */
export const setHubDevices = (devices: Array<HubDevice>): void => {
  useHubStore.setState({ devices });
};

/**
 * Replace the detected motor ports. No-op when the list is unchanged.
 */
export const setHubMotorPorts = (ports: Array<number>): void => {
  useHubStore.setState(prev => {
    const same =
      prev.motorPorts.length === ports.length &&
      prev.motorPorts.every((port, index) => port === ports[index]);

    return same ? prev : { motorPorts: ports };
  });
};

/**
 * Update hub battery level. No-op when the level did not change.
 */
export const setHubBatteryLevel = (level: Nullable<number>): void => {
  useHubStore.setState(prev =>
    Object.is(prev.batteryLevel, level) ? prev : { batteryLevel: level },
  );
};

/**
 * Reset store to initial state (used on disconnect).
 */
export const resetHubStore = (): void => {
  useHubStore.setState({ ...INITIAL_STATE });
};
