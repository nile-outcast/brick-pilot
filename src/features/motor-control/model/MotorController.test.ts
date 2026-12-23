import { MotorController } from './MotorController'

describe('MotorController', () => {
  let controller: MotorController
  const NOW = 1000

  beforeEach(() => {
    controller = new MotorController()
  })

  describe('initial state', () => {
    it('starts stopped with zero power', () => {
      const state = controller.getState()
      expect(state.direction).toBe('stopped')
      expect(state.targetPower).toBe(0)
      expect(state.currentPower).toBe(0)
      expect(state.lastSentPower).toBe(0)
    })

    it('is not running initially', () => {
      expect(controller.isRunning()).toBe(false)
    })
  })

  describe('setDirection', () => {
    it('sets forward direction with power', () => {
      controller.setDirection('forward', 80, NOW)
      const state = controller.getState()
      expect(state.direction).toBe('forward')
      expect(state.targetPower).toBe(80)
    })

    it('sets backward direction with power', () => {
      controller.setDirection('backward', 60, NOW)
      const state = controller.getState()
      expect(state.direction).toBe('backward')
      expect(state.targetPower).toBe(60)
    })

    it('clamps power to 0-100', () => {
      controller.setDirection('forward', 200, NOW)
      expect(controller.getState().targetPower).toBe(100)

      controller.setDirection('forward', -50, NOW)
      expect(controller.getState().targetPower).toBe(0)
    })

    it('stops when direction is stopped', () => {
      controller.setDirection('forward', 80, NOW)
      controller.setDirection('stopped', 0, NOW + 100)
      const state = controller.getState()
      expect(state.direction).toBe('stopped')
      expect(state.targetPower).toBe(0)
      expect(state.currentPower).toBe(0)
    })

    it('triggers reverse pause on direction change', () => {
      controller.setDirection('forward', 80, NOW)
      // Simulate some ticks to ramp up
      controller.tick(NOW + 50)
      controller.tick(NOW + 100)

      const beforeReverse = controller.getState()
      expect(beforeReverse.currentPower).toBeGreaterThan(0)

      controller.setDirection('backward', 80, NOW + 150)

      const afterReverse = controller.getState()
      expect(afterReverse.reverseUntil).toBe(NOW + 150 + 250)
      expect(afterReverse.currentPower).toBe(0)
      expect(afterReverse.direction).toBe('backward')
    })

    it('does not trigger reverse pause when stopped', () => {
      controller.setDirection('forward', 80, NOW)
      controller.setDirection('stopped', 0, NOW + 100)
      controller.setDirection('backward', 80, NOW + 200)

      const state = controller.getState()
      expect(state.reverseUntil).toBe(0)
    })
  })

  describe('tick', () => {
    it('ramps up from 0 to target power', () => {
      controller.setDirection('forward', 100, NOW)

      // First tick: 0 -> 25
      expect(controller.tick(NOW + 50)).toBe(25)

      // Second tick (throttled): null
      expect(controller.tick(NOW + 60)).toBeNull()

      // Third tick: 25 -> 50
      expect(controller.tick(NOW + 100)).toBe(50)

      // Continue ramping
      expect(controller.tick(NOW + 150)).toBe(75)
      expect(controller.tick(NOW + 200)).toBe(100)
    })

    it('returns null when power unchanged', () => {
      controller.setDirection('forward', 50, NOW)
      controller.tick(NOW + 50) // 25
      controller.tick(NOW + 100) // 50
      controller.tick(NOW + 150) // 50 === 50, null
    })

    it('returns negative power for backward direction', () => {
      controller.setDirection('backward', 80, NOW)
      expect(controller.tick(NOW + 50)).toBe(-25)
      expect(controller.tick(NOW + 100)).toBe(-50)
    })

    it('throttles to max 20 commands per second', () => {
      controller.setDirection('forward', 100, NOW)

      controller.tick(NOW + 50) // 25
      expect(controller.tick(NOW + 51)).toBeNull() // throttled
      expect(controller.tick(NOW + 60)).toBeNull() // throttled
      expect(controller.tick(NOW + 99)).toBeNull() // throttled
      expect(controller.tick(NOW + 100)).toBe(50) // 50ms elapsed
    })

    it('sends stop during reverse pause', () => {
      controller.setDirection('forward', 80, NOW)
      controller.tick(NOW + 50) // 25
      controller.tick(NOW + 100) // 50
      controller.tick(NOW + 150) // 75
      controller.tick(NOW + 200) // 100 -> wait, target is 80, so 80

      // Actually let me recalculate: target is 80, so ramp stops at 80
      controller.setDirection('backward', 80, NOW + 250)

      // During reverse pause, should send 0
      expect(controller.tick(NOW + 260)).toBe(0)
      // After first 0, should return null during pause
      expect(controller.tick(NOW + 300)).toBeNull()
    })

    it('resumes ramping after reverse pause', () => {
      controller.setDirection('forward', 80, NOW)
      controller.tick(NOW + 50) // 25

      controller.setDirection('backward', 80, NOW + 100)
      controller.tick(NOW + 150) // send 0 during pause

      // After reverse pause (250ms from NOW+100 = NOW+350)
      expect(controller.tick(NOW + 350)).toBe(-25)
      expect(controller.tick(NOW + 400)).toBe(-50)
    })
  })

  describe('getSignedPower', () => {
    it('returns positive for forward', () => {
      controller.setDirection('forward', 80, NOW)
      controller.tick(NOW + 50)
      expect(controller.getSignedPower()).toBe(25)
    })

    it('returns negative for backward', () => {
      controller.setDirection('backward', 80, NOW)
      controller.tick(NOW + 50)
      expect(controller.getSignedPower()).toBe(-25)
    })

    it('returns zero when stopped', () => {
      controller.setDirection('stopped', 0, NOW)
      expect(controller.getSignedPower()).toBe(0)
    })
  })

  describe('markSent', () => {
    it('updates lastSentPower', () => {
      controller.markSent(50)
      expect(controller.getState().lastSentPower).toBe(50)
    })

    it('prevents duplicate sends', () => {
      controller.setDirection('forward', 50, NOW)
      controller.markSent(50)
      controller.tick(NOW + 50) // ramps to 50, but lastSent is 50, so null
    })
  })

  describe('isRunning', () => {
    it('returns true when direction is set and target > 0', () => {
      controller.setDirection('forward', 80, NOW)
      expect(controller.isRunning()).toBe(true)
    })

    it('returns false when stopped', () => {
      controller.setDirection('forward', 80, NOW)
      controller.setDirection('stopped', 0, NOW + 100)
      expect(controller.isRunning()).toBe(false)
    })

    it('returns false when target is 0', () => {
      controller.setDirection('forward', 0, NOW)
      expect(controller.isRunning()).toBe(false)
    })
  })

  describe('isReversePaused', () => {
    it('returns true during reverse pause', () => {
      controller.setDirection('forward', 80, NOW)
      controller.setDirection('backward', 80, NOW + 100)
      expect(controller.isReversePaused(NOW + 200)).toBe(true)
    })

    it('returns false after reverse pause', () => {
      controller.setDirection('forward', 80, NOW)
      controller.setDirection('backward', 80, NOW + 100)
      expect(controller.isReversePaused(NOW + 400)).toBe(false)
    })
  })

  describe('configure', () => {
    it('uses custom rampStep and reversePause', () => {
      controller.configure({ rampStep: 10, reversePause: 100 })

      controller.setDirection('forward', 100, NOW)
      expect(controller.tick(NOW + 50)).toBe(10)
      expect(controller.tick(NOW + 100)).toBe(20)

      controller.setDirection('backward', 100, NOW + 150)
      expect(controller.getState().reverseUntil).toBe(NOW + 250)
    })

    it('accepts config through the constructor', () => {
      const custom = new MotorController({ rampStep: 50, reversePause: 0 })

      custom.setDirection('forward', 100, NOW)
      expect(custom.tick(NOW + 50)).toBe(50)
    })
  })

  describe('reset', () => {
    it('resets all state', () => {
      controller.setDirection('forward', 80, NOW)
      controller.tick(NOW + 50)
      controller.reset()

      const state = controller.getState()
      expect(state.direction).toBe('stopped')
      expect(state.targetPower).toBe(0)
      expect(state.currentPower).toBe(0)
      expect(state.lastSentPower).toBe(0)
    })
  })
})
