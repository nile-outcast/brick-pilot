import {
  clampPower,
  buildMotorCommand,
  toBase64,
  fromBase64,
  isLikelyHubName,
  MOTOR_PORT,
} from '../protocol';

describe('clampPower', () => {
  it('clamps values to [-100, 100]', () => {
    expect(clampPower(-200)).toBe(-100);
    expect(clampPower(-50)).toBe(-50);
    expect(clampPower(0)).toBe(0);
    expect(clampPower(50)).toBe(50);
    expect(clampPower(200)).toBe(100);
  });

  it('rounds to nearest integer', () => {
    expect(clampPower(49.7)).toBe(50);
    expect(clampPower(-49.7)).toBe(-50);
    expect(clampPower(50.4)).toBe(50);
  });
});

describe('buildMotorCommand', () => {
  it('builds correct packet for positive power', () => {
    const cmd = buildMotorCommand(100);
    expect(cmd).toEqual(Uint8Array.from([MOTOR_PORT, 0x01, 0x01, 100]));
  });

  it('builds correct packet for negative power', () => {
    const cmd = buildMotorCommand(-100);
    expect(cmd).toEqual(Uint8Array.from([MOTOR_PORT, 0x01, 0x01, 0x9c])); // -100 as signed int8
  });

  it('builds correct packet for zero power', () => {
    const cmd = buildMotorCommand(0);
    expect(cmd).toEqual(Uint8Array.from([MOTOR_PORT, 0x01, 0x01, 0x00]));
  });

  it('builds correct packet for custom port', () => {
    const cmd = buildMotorCommand(50, 2);
    expect(cmd).toEqual(Uint8Array.from([2, 0x01, 0x01, 50]));
  });

  it('clamps power before building', () => {
    const cmd = buildMotorCommand(200);
    expect(cmd[3]).toBe(100);
  });
});

describe('toBase64 / fromBase64', () => {
  it('roundtrips correctly', () => {
    const original = Uint8Array.from([1, 2, 3, 4, 5]);
    const base64 = toBase64(original);
    const decoded = fromBase64(base64);
    expect(decoded).toEqual(original);
  });

  it('encodes motor command correctly', () => {
    const cmd = buildMotorCommand(100);
    const base64 = toBase64(cmd);
    expect(base64).toBe('AQEBZA=='); // [1, 1, 1, 100] in base64
  });
});

describe('isLikelyHubName', () => {
  it('matches LPF2 names', () => {
    expect(isLikelyHubName('LPF2 Smart Hub 2 I/O')).toBe(true);
    expect(isLikelyHubName('lpf2 hub')).toBe(true);
    expect(isLikelyHubName('My Lpf2 Device')).toBe(true);
  });

  it('matches WeDo names', () => {
    expect(isLikelyHubName('LEGO WeDo 2.0')).toBe(true);
    expect(isLikelyHubName('wedo hub')).toBe(true);
  });

  it('matches renamed hub', () => {
    expect(isLikelyHubName('u0001')).toBe(true);
  });

  it('rejects non-matching names', () => {
    expect(isLikelyHubName('Some Other Device')).toBe(false);
    expect(isLikelyHubName('')).toBe(false);
    expect(isLikelyHubName(null)).toBe(false);
    expect(isLikelyHubName(undefined)).toBe(false);
  });

  it('handles whitespace', () => {
    expect(isLikelyHubName('  LPF2 Hub  ')).toBe(true);
  });
});