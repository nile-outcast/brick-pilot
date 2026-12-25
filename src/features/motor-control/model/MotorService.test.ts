import { AppState } from 'react-native'

import { resetHubStore, setHubStatus, useHubStore } from '@/entities/hub'
import {
  DEFAULT_SETTINGS,
  resetSettings,
  setSettingsDefaultPower,
  setSettingsHeartbeatInterval,
  setSettingsMaxPower,
  setSettingsMinPower,
  setSettingsRampStep,
  setSettingsReversePause,
} from '@/entities/settings'
import { MIN_POWER } from '@/shared/config/constants'

import { MotorService } from './MotorService'
import { useMotorStore } from './motorStore'

/** Flush pending microtasks (async send queue) */
const flushMicrotasks = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

describe('MotorService', () => {
  let transport: { isReady: () => boolean; send: jest.Mock }
  let service: MotorService

  beforeEach(() => {
    jest.useFakeTimers()
    resetHubStore()
    resetSettings()
    useMotorStore.setState({
      power: DEFAULT_SETTINGS.defaultPower,
      direction: 'stopped',
      controlMode: 'buttons',
    })

    transport = {
      isReady: () => useHubStore.getState().status === 'ready',
      send: jest.fn().mockResolvedValue(true),
    }
    service = new MotorService(transport)
  })

  afterEach(() => {
    service.dispose()
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  describe('startDirection', () => {
    it('does nothing when hub is not ready', () => {
      service.startForward()
      expect(useMotorStore.getState().direction).toBe('stopped')
    })

    it('starts forward when hub is ready', () => {
      setHubStatus('ready')
      service.startForward()
      expect(useMotorStore.getState().direction).toBe('forward')
    })

    it('starts backward when hub is ready', () => {
      setHubStatus('ready')
      service.startBackward()
      expect(useMotorStore.getState().direction).toBe('backward')
    })
  })

  describe('ramp', () => {
    it('ramps power up in steps of 25', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(25)

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(50)

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(75)

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(
        DEFAULT_SETTINGS.defaultPower,
      )
    })

    it('sends negative power when moving backward', async () => {
      setHubStatus('ready')
      service.start()
      service.startBackward()

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(-25)
    })

    it('sends nothing when power does not change', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()

      await jest.advanceTimersByTimeAsync(200)
      transport.send.mockClear()

      await jest.advanceTimersByTimeAsync(100)
      // Only heartbeat may fire, no ramp commands
      expect(
        transport.send.mock.calls.every(
          ([power]) => power === DEFAULT_SETTINGS.defaultPower,
        ),
      ).toBe(true)
    })
  })

  describe('setPower', () => {
    it('applies new power immediately while running', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()
      service.setPower(50)

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(25)

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(50)
    })

    it('clamps power to MIN_POWER-MAX_POWER', () => {
      service.setPower(500)
      expect(useMotorStore.getState().power).toBe(100)

      service.setPower(-10)
      expect(useMotorStore.getState().power).toBe(MIN_POWER)

      service.setPower(5)
      expect(useMotorStore.getState().power).toBe(MIN_POWER)
    })

    it('does not send anything when motor is stopped', async () => {
      setHubStatus('ready')
      service.start()
      service.setPower(60)

      await jest.advanceTimersByTimeAsync(200)
      expect(transport.send).not.toHaveBeenCalled()
    })
  })

  describe('stop', () => {
    it('sends zero immediately', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()
      await jest.advanceTimersByTimeAsync(100)

      transport.send.mockClear()
      service.stop()

      expect(transport.send).toHaveBeenCalledWith(0)
      expect(useMotorStore.getState().direction).toBe('stopped')
      await flushMicrotasks()
    })

    it('sends zero even when a previous write is still in flight', async () => {
      let release: (value: boolean) => void = () => {}

      transport.send.mockImplementationOnce(
        () =>
          new Promise<boolean>(resolve => {
            release = () => resolve(true)
          }),
      )

      setHubStatus('ready')
      service.start()
      service.startForward()

      // First command is being written (ramp step 25)
      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenCalledWith(25)

      // Stop arrives while the write is still pending
      service.stop()
      release(true)
      await flushMicrotasks()

      expect(transport.send).toHaveBeenLastCalledWith(0)
    })

    it('retries a failed write', async () => {
      transport.send.mockResolvedValueOnce(false)
      transport.send.mockResolvedValue(true)

      setHubStatus('ready')
      service.start()
      service.stop()

      await flushMicrotasks()
      expect(transport.send).toHaveBeenCalledTimes(2)
      expect(transport.send).toHaveBeenLastCalledWith(0)
    })
  })

  describe('heartbeat', () => {
    it('repeats current power while the motor is running', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()

      await jest.advanceTimersByTimeAsync(200)
      transport.send.mockClear()

      await jest.advanceTimersByTimeAsync(250)
      expect(transport.send).toHaveBeenCalledWith(DEFAULT_SETTINGS.defaultPower)
    })

    it('does not send while stopped', async () => {
      setHubStatus('ready')
      service.start()

      await jest.advanceTimersByTimeAsync(1000)
      expect(transport.send).not.toHaveBeenCalled()
    })
  })

  describe('reverse', () => {
    it('pauses before changing direction', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()
      await jest.advanceTimersByTimeAsync(100)

      transport.send.mockClear()
      service.startBackward()

      // During the pause only a stop command is sent
      await jest.advanceTimersByTimeAsync(100)
      expect(transport.send).toHaveBeenCalledWith(0)
      expect(
        transport.send.mock.calls.filter(([power]) => power === -25),
      ).toHaveLength(0)

      // After the pause the motor ramps up backwards
      await jest.advanceTimersByTimeAsync(300)
      const powers = transport.send.mock.calls.map(([power]) => power)
      expect(powers).toContain(-25)
      expect(transport.send.mock.calls.at(-1)?.[0]).toBeLessThan(0)
    })
  })

  describe('drive', () => {
    it('does nothing when hub is not ready', async () => {
      service.start()
      service.drive(60)

      expect(useMotorStore.getState().direction).toBe('stopped')
      await jest.advanceTimersByTimeAsync(200)
      expect(transport.send).not.toHaveBeenCalled()
    })

    it('ignores zero while stopped', async () => {
      setHubStatus('ready')
      service.start()
      service.drive(0)

      expect(useMotorStore.getState().direction).toBe('stopped')
      await jest.advanceTimersByTimeAsync(300)
      expect(transport.send).not.toHaveBeenCalled()
    })

    it('sets forward direction with positive power', async () => {
      setHubStatus('ready')
      service.start()
      service.drive(60)

      expect(useMotorStore.getState().direction).toBe('forward')
      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(25)
    })

    it('sets backward direction with negative power', async () => {
      setHubStatus('ready')
      service.start()
      service.drive(-60)

      expect(useMotorStore.getState().direction).toBe('backward')
      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(-25)
    })

    it('raises a small power to MIN_POWER', async () => {
      setHubStatus('ready')
      service.start()
      service.drive(5)

      expect(useMotorStore.getState().direction).toBe('forward')
      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(MIN_POWER)
    })

    it('clamps signed power to the motor limit', async () => {
      setHubStatus('ready')
      service.start()
      service.drive(-500)

      await jest.advanceTimersByTimeAsync(200)
      expect(transport.send).toHaveBeenLastCalledWith(-100)
    })

    it('does not change slider power', () => {
      setHubStatus('ready')
      service.start()
      service.setPower(40)
      service.drive(60)

      expect(useMotorStore.getState().power).toBe(40)
    })

    it('keeps direction and ramps down on zero', async () => {
      setHubStatus('ready')
      service.start()
      service.drive(60)
      await jest.advanceTimersByTimeAsync(150)
      transport.send.mockClear()

      service.drive(0)
      expect(useMotorStore.getState().direction).toBe('forward')

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(35)

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(10)

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(0)
      expect(useMotorStore.getState().direction).toBe('forward')
    })

    it('pauses before reversing through the center', async () => {
      setHubStatus('ready')
      service.start()
      service.drive(60)
      await jest.advanceTimersByTimeAsync(150)
      transport.send.mockClear()

      service.drive(0)
      service.drive(-60)

      // During the pause only a stop command is sent
      await jest.advanceTimersByTimeAsync(100)
      expect(transport.send).toHaveBeenCalledWith(0)
      expect(transport.send.mock.calls.every(([power]) => power >= 0)).toBe(
        true,
      )

      // After the pause the motor ramps up backwards
      await jest.advanceTimersByTimeAsync(300)
      const powers = transport.send.mock.calls.map(([power]) => power)
      expect(powers).toContain(-25)
      expect(transport.send.mock.calls.at(-1)?.[0]).toBeLessThan(0)
    })
  })

  describe('connection loss', () => {
    it('resets direction when hub disconnects', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()
      await jest.advanceTimersByTimeAsync(100)

      setHubStatus('idle')
      expect(useMotorStore.getState().direction).toBe('stopped')

      transport.send.mockClear()
      await jest.advanceTimersByTimeAsync(500)
      expect(transport.send).not.toHaveBeenCalled()
    })
  })

  describe('app state', () => {
    it('stops the motor when the app goes to background', async () => {
      const handlers: Array<(state: string) => void> = []
      const addEventListenerSpy = jest
        .spyOn(AppState, 'addEventListener')
        .mockImplementation(((_event: string, h: (state: string) => void) => {
          handlers.push(h)

          return { remove: jest.fn() }
        }) as never)

      setHubStatus('ready')
      service.start()
      service.startForward()
      await jest.advanceTimersByTimeAsync(100)

      transport.send.mockClear()
      handlers.forEach(handler => handler('background'))

      expect(transport.send).toHaveBeenCalledWith(0)
      expect(useMotorStore.getState().direction).toBe('stopped')
      expect(addEventListenerSpy).toHaveBeenCalled()
    })
  })

  describe('settings', () => {
    it('clamps power to the configured maxPower', () => {
      setSettingsMaxPower(60)

      service.setPower(90)
      expect(useMotorStore.getState().power).toBe(60)
    })

    it('lowers current power when maxPower decreases', () => {
      setHubStatus('ready')
      service.start()
      service.setPower(90)

      setSettingsMaxPower(60)
      expect(useMotorStore.getState().power).toBe(60)
    })

    it('uses rampStep from settings', async () => {
      setSettingsRampStep(10)

      setHubStatus('ready')
      service.start()
      service.startForward()

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenLastCalledWith(10)
    })

    it('uses reversePause from settings', async () => {
      setSettingsReversePause(500)

      setHubStatus('ready')
      service.start()
      service.startForward()
      await jest.advanceTimersByTimeAsync(200)

      transport.send.mockClear()
      service.startBackward()

      await jest.advanceTimersByTimeAsync(400)
      const negative = transport.send.mock.calls.filter(([power]) => power < 0)
      expect(negative).toHaveLength(0)
    })

    it('restarts the heartbeat with a new interval', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()
      await jest.advanceTimersByTimeAsync(200)

      transport.send.mockClear()
      setSettingsHeartbeatInterval(100)

      await jest.advanceTimersByTimeAsync(100)
      expect(transport.send).toHaveBeenCalledWith(DEFAULT_SETTINGS.defaultPower)
    })

    it('drives with the configured maxPower', async () => {
      setSettingsMaxPower(60)

      setHubStatus('ready')
      service.start()
      service.drive(-500)

      await jest.advanceTimersByTimeAsync(300)
      expect(transport.send).toHaveBeenLastCalledWith(-60)
    })

    it('clamps power to the configured minPower', () => {
      setSettingsMinPower(40)

      service.setPower(5)
      expect(useMotorStore.getState().power).toBe(40)
    })

    it('raises current power when minPower increases', () => {
      setHubStatus('ready')
      service.start()
      service.setPower(30)

      setSettingsMinPower(40)
      expect(useMotorStore.getState().power).toBe(40)
    })

    it('drives with the configured minPower', async () => {
      setSettingsMinPower(40)

      setHubStatus('ready')
      service.start()
      service.drive(5)

      await jest.advanceTimersByTimeAsync(300)
      expect(transport.send).toHaveBeenLastCalledWith(40)
    })

    it('applies defaultPower on start', () => {
      setSettingsDefaultPower(55)

      service.start()

      expect(useMotorStore.getState().power).toBe(55)
    })

    it('applies defaultPower changes while the motor is stopped', () => {
      service.start()

      setSettingsDefaultPower(45)

      expect(useMotorStore.getState().power).toBe(45)
    })

    it('ignores defaultPower changes while the motor is running', () => {
      setHubStatus('ready')
      service.start()
      service.startForward()

      setSettingsDefaultPower(45)

      expect(useMotorStore.getState().power).toBe(DEFAULT_SETTINGS.defaultPower)
    })

    it('clamps defaultPower to the configured limits', () => {
      setSettingsMinPower(40)
      setSettingsMaxPower(60)
      service.start()

      setSettingsDefaultPower(0)
      expect(useMotorStore.getState().power).toBe(40)

      setSettingsMaxPower(90)
      setSettingsDefaultPower(100)
      expect(useMotorStore.getState().power).toBe(90)
    })
  })

  describe('lifecycle', () => {
    it('stops sending after dispose', async () => {
      setHubStatus('ready')
      service.start()
      service.startForward()
      await jest.advanceTimersByTimeAsync(100)

      service.dispose()
      transport.send.mockClear()

      await jest.advanceTimersByTimeAsync(500)
      expect(transport.send).not.toHaveBeenCalled()
    })

    it('is idempotent on repeated start', async () => {
      setHubStatus('ready')
      service.start()
      service.start()
      service.startForward()

      await jest.advanceTimersByTimeAsync(50)
      expect(transport.send).toHaveBeenCalledTimes(1)
    })
  })
})
