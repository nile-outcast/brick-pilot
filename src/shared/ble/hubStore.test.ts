import {
  resetHubStore,
  setHubBatteryLevel,
  setHubDevices,
  setHubMotorPorts,
  setHubStatus,
  useHubStore,
} from './hubStore';

describe('hubStore', () => {
  beforeEach(() => {
    resetHubStore();
  });

  it('starts with initial state', () => {
    expect(useHubStore.getState()).toEqual({
      status: 'idle',
      devices: [],
      motorPorts: [],
      batteryLevel: null,
    });
  });

  describe('setHubStatus', () => {
    it('updates status', () => {
      setHubStatus('scanning');
      expect(useHubStore.getState().status).toBe('scanning');
    });

    it('keeps the same state object when status did not change', () => {
      setHubStatus('scanning');
      const before = useHubStore.getState();

      setHubStatus('scanning');
      expect(useHubStore.getState()).toBe(before);
    });
  });

  describe('setHubDevices', () => {
    it('replaces the devices array', () => {
      const device = { id: 'hub-1', name: 'LPF2 Smart Hub 2 I/O', rssi: -70 };

      setHubDevices([device]);
      expect(useHubStore.getState().devices).toEqual([device]);

      setHubDevices([]);
      expect(useHubStore.getState().devices).toEqual([]);
    });
  });

  describe('setHubMotorPorts', () => {
    it('replaces the motor ports array', () => {
      setHubMotorPorts([1]);
      expect(useHubStore.getState().motorPorts).toEqual([1]);
    });

    it('keeps the same state object when ports did not change', () => {
      setHubMotorPorts([1, 2]);
      const before = useHubStore.getState();

      setHubMotorPorts([1, 2]);
      expect(useHubStore.getState()).toBe(before);
    });

    it('detects port changes', () => {
      setHubMotorPorts([1]);
      setHubMotorPorts([1, 2]);
      expect(useHubStore.getState().motorPorts).toEqual([1, 2]);
    });
  });

  describe('setHubBatteryLevel', () => {
    it('updates battery level', () => {
      setHubBatteryLevel(80);
      expect(useHubStore.getState().batteryLevel).toBe(80);
    });

    it('keeps the same state object when level did not change', () => {
      setHubBatteryLevel(80);
      const before = useHubStore.getState();

      setHubBatteryLevel(80);
      expect(useHubStore.getState()).toBe(before);
    });

    it('clears battery level with null', () => {
      setHubBatteryLevel(80);
      setHubBatteryLevel(null);
      expect(useHubStore.getState().batteryLevel).toBeNull();
    });
  });

  describe('resetHubStore', () => {
    it('clears all state', () => {
      setHubStatus('ready');
      setHubDevices([{ id: 'hub-1', name: 'LPF2' }]);
      setHubMotorPorts([1]);
      setHubBatteryLevel(80);

      resetHubStore();

      expect(useHubStore.getState()).toEqual({
        status: 'idle',
        devices: [],
        motorPorts: [],
        batteryLevel: null,
      });
    });
  });
});
