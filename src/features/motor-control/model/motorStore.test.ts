import { DEFAULT_POWER } from '../../../shared/config/constants';
import {
  setMotorDirection,
  setMotorPower,
  useMotorStore,
} from './motorStore';

describe('motorStore', () => {
  beforeEach(() => {
    useMotorStore.setState({ power: DEFAULT_POWER, direction: 'stopped' });
  });

  it('starts with default power and stopped direction', () => {
    expect(useMotorStore.getState()).toEqual({
      power: DEFAULT_POWER,
      direction: 'stopped',
    });
  });

  describe('setMotorPower', () => {
    it('updates power', () => {
      setMotorPower(40);
      expect(useMotorStore.getState().power).toBe(40);
    });

    it('keeps the same state object when power did not change', () => {
      const before = useMotorStore.getState();

      setMotorPower(DEFAULT_POWER);
      expect(useMotorStore.getState()).toBe(before);
    });
  });

  describe('setMotorDirection', () => {
    it('updates direction', () => {
      setMotorDirection('forward');
      expect(useMotorStore.getState().direction).toBe('forward');
    });

    it('keeps the same state object when direction did not change', () => {
      setMotorDirection('forward');
      const before = useMotorStore.getState();

      setMotorDirection('forward');
      expect(useMotorStore.getState()).toBe(before);
    });
  });
});