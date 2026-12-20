import { parsePortTypeEvent } from '../portType';

describe('parsePortTypeEvent', () => {
  it('parses motor connected event', () => {
    // [port=1, connected=0x01, connectId=0x00, typeId=0x01 (motor)]
    const event = parsePortTypeEvent(Uint8Array.from([1, 0x01, 0x00, 0x01]));
    expect(event).toEqual({
      port: 1,
      attached: true,
      deviceType: 'motor',
    });
  });

  it('parses tilt sensor connected event', () => {
    // [port=2, connected=0x01, connectId=0x01, typeId=0x22 (tilt)]
    const event = parsePortTypeEvent(Uint8Array.from([2, 0x01, 0x01, 0x22]));
    expect(event).toEqual({
      port: 2,
      attached: true,
      deviceType: 'tilt',
    });
  });

  it('parses motion sensor connected event', () => {
    const event = parsePortTypeEvent(Uint8Array.from([1, 0x01, 0x00, 0x23]));
    expect(event).toEqual({
      port: 1,
      attached: true,
      deviceType: 'motion',
    });
  });

  it('parses generic sensor connected event', () => {
    const event = parsePortTypeEvent(Uint8Array.from([2, 0x01, 0x00, 0x24]));
    expect(event).toEqual({
      port: 2,
      attached: true,
      deviceType: 'generic',
    });
  });

  it('parses disconnected event', () => {
    // [port=1, disconnected=0x00]
    const event = parsePortTypeEvent(Uint8Array.from([1, 0x00]));
    expect(event).toEqual({
      port: 1,
      attached: false,
      deviceType: null,
    });
  });

  it('handles unknown device type', () => {
    const event = parsePortTypeEvent(Uint8Array.from([1, 0x01, 0x00, 0xff]));
    expect(event).toEqual({
      port: 1,
      attached: true,
      deviceType: 'unknown',
    });
  });

  it('returns null for internal ports (3-6)', () => {
    expect(parsePortTypeEvent(Uint8Array.from([3, 0x01, 0x00, 0x01]))).toBeNull();
    expect(parsePortTypeEvent(Uint8Array.from([4, 0x00]))).toBeNull();
    expect(parsePortTypeEvent(Uint8Array.from([6, 0x01, 0x00, 0x01]))).toBeNull();
  });

  it('returns null for invalid events', () => {
    expect(parsePortTypeEvent(Uint8Array.from([]))).toBeNull();
    expect(parsePortTypeEvent(Uint8Array.from([1]))).toBeNull();
    expect(parsePortTypeEvent(Uint8Array.from([1, 0x01]))).toBeNull(); // connected but no type
  });
});