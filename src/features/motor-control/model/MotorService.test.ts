import { AppState } from 'react-native';
import {
  resetHubStore,
  setHubStatus,
  useHubStore,
} from '../../../shared/ble/hubStore';
import { DEFAULT_POWER } from '../../../shared/config/constants';
import { MotorService } from './MotorService';
import { useMotorStore } from './motorStore';

/** Flush pending microtasks (async send queue) */
const flushMicrotasks = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

describe('MotorService', () => {
  let transport: { isReady: () => boolean; send: jest.Mock };
  let service: MotorService;

  beforeEach(() => {
    jest.useFakeTimers();
    resetHubStore();
    useMotorStore.setState({ power: DEFAULT_POWER, direction: 'stopped' });

    transport = {
      isReady: () => useHubStore.getState().status === 'ready',
      send: jest.fn().mockResolvedValue(true),
    };
    service = new MotorService(transport);
  });

  afterEach(() => {
    service.dispose();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('startDirection', () => {
    it('does nothing when hub is not ready', () => {
      service.startForward();
      expect(useMotorStore.getState().direction).toBe('stopped');
    });

    it('starts forward when hub is ready', () => {
      setHubStatus('ready');
      service.startForward();
      expect(useMotorStore.getState().direction).toBe('forward');
    });

    it('starts backward when hub is ready', () => {
      setHubStatus('ready');
      service.startBackward();
      expect(useMotorStore.getState().direction).toBe('backward');
    });
  });

  describe('ramp', () => {
    it('ramps power up in steps of 25', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenLastCalledWith(25);

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenLastCalledWith(50);

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenLastCalledWith(75);

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenLastCalledWith(DEFAULT_POWER);
    });

    it('sends negative power when moving backward', async () => {
      setHubStatus('ready');
      service.start();
      service.startBackward();

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenLastCalledWith(-25);
    });

    it('sends nothing when power does not change', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();

      await jest.advanceTimersByTimeAsync(200);
      transport.send.mockClear();

      await jest.advanceTimersByTimeAsync(100);
      // Only heartbeat may fire, no ramp commands
      expect(
        transport.send.mock.calls.every(([power]) => power === DEFAULT_POWER),
      ).toBe(true);
    });
  });

  describe('setPower', () => {
    it('applies new power immediately while running', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();
      service.setPower(50);

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenLastCalledWith(25);

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenLastCalledWith(50);
    });

    it('clamps power to 0-100', () => {
      service.setPower(500);
      expect(useMotorStore.getState().power).toBe(100);

      service.setPower(-10);
      expect(useMotorStore.getState().power).toBe(0);
    });

    it('does not send anything when motor is stopped', async () => {
      setHubStatus('ready');
      service.start();
      service.setPower(60);

      await jest.advanceTimersByTimeAsync(200);
      expect(transport.send).not.toHaveBeenCalled();
    });
  });

  describe('stop', () => {
    it('sends zero immediately', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();
      await jest.advanceTimersByTimeAsync(100);

      transport.send.mockClear();
      service.stop();

      expect(transport.send).toHaveBeenCalledWith(0);
      expect(useMotorStore.getState().direction).toBe('stopped');
      await flushMicrotasks();
    });

    it('sends zero even when a previous write is still in flight', async () => {
      let release: (value: boolean) => void = () => {};
      transport.send.mockImplementationOnce(
        () =>
          new Promise<boolean>(resolve => {
            release = () => resolve(true);
          }),
      );

      setHubStatus('ready');
      service.start();
      service.startForward();

      // First command is being written (ramp step 25)
      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenCalledWith(25);

      // Stop arrives while the write is still pending
      service.stop();
      release(true);
      await flushMicrotasks();

      expect(transport.send).toHaveBeenLastCalledWith(0);
    });

    it('retries a failed write', async () => {
      transport.send.mockResolvedValueOnce(false);
      transport.send.mockResolvedValue(true);

      setHubStatus('ready');
      service.start();
      service.stop();

      await flushMicrotasks();
      expect(transport.send).toHaveBeenCalledTimes(2);
      expect(transport.send).toHaveBeenLastCalledWith(0);
    });
  });

  describe('heartbeat', () => {
    it('repeats current power while the motor is running', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();

      await jest.advanceTimersByTimeAsync(200);
      transport.send.mockClear();

      await jest.advanceTimersByTimeAsync(250);
      expect(transport.send).toHaveBeenCalledWith(DEFAULT_POWER);
    });

    it('does not send while stopped', async () => {
      setHubStatus('ready');
      service.start();

      await jest.advanceTimersByTimeAsync(1000);
      expect(transport.send).not.toHaveBeenCalled();
    });
  });

  describe('reverse', () => {
    it('pauses before changing direction', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();
      await jest.advanceTimersByTimeAsync(100);

      transport.send.mockClear();
      service.startBackward();

      // During the pause only a stop command is sent
      await jest.advanceTimersByTimeAsync(100);
      expect(transport.send).toHaveBeenCalledWith(0);
      expect(
        transport.send.mock.calls.filter(([power]) => power === -25),
      ).toHaveLength(0);

      // After the pause the motor ramps up backwards
      await jest.advanceTimersByTimeAsync(300);
      const powers = transport.send.mock.calls.map(([power]) => power);
      expect(powers).toContain(-25);
      expect(transport.send.mock.calls.at(-1)?.[0]).toBeLessThan(0);
    });
  });

  describe('connection loss', () => {
    it('resets direction when hub disconnects', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();
      await jest.advanceTimersByTimeAsync(100);

      setHubStatus('idle');
      expect(useMotorStore.getState().direction).toBe('stopped');

      transport.send.mockClear();
      await jest.advanceTimersByTimeAsync(500);
      expect(transport.send).not.toHaveBeenCalled();
    });
  });

  describe('app state', () => {
    it('stops the motor when the app goes to background', async () => {
      const handlers: Array<(state: string) => void> = [];
      const addEventListenerSpy = jest
        .spyOn(AppState, 'addEventListener')
        .mockImplementation(((_event: string, h: (state: string) => void) => {
          handlers.push(h);
          return { remove: jest.fn() };
        }) as never);

      setHubStatus('ready');
      service.start();
      service.startForward();
      await jest.advanceTimersByTimeAsync(100);

      transport.send.mockClear();
      handlers.forEach(handler => handler('background'));

      expect(transport.send).toHaveBeenCalledWith(0);
      expect(useMotorStore.getState().direction).toBe('stopped');
      expect(addEventListenerSpy).toHaveBeenCalled();
    });
  });

  describe('lifecycle', () => {
    it('stops sending after dispose', async () => {
      setHubStatus('ready');
      service.start();
      service.startForward();
      await jest.advanceTimersByTimeAsync(100);

      service.dispose();
      transport.send.mockClear();

      await jest.advanceTimersByTimeAsync(500);
      expect(transport.send).not.toHaveBeenCalled();
    });

    it('is idempotent on repeated start', async () => {
      setHubStatus('ready');
      service.start();
      service.start();
      service.startForward();

      await jest.advanceTimersByTimeAsync(50);
      expect(transport.send).toHaveBeenCalledTimes(1);
    });
  });
});
