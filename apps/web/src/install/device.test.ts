import { describe, expect, it } from 'vitest';
import { deviceOf } from './device';

describe('deviceOf', () => {
  it('tells phones, tablets and computers apart', () => {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605';
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)', 5)).toBe('ios');
    expect(deviceOf(mac, 5)).toBe('ios');
    expect(deviceOf(mac, 0)).toBe('computer');
    expect(deviceOf('Mozilla/5.0 (Linux; Android 16; Pixel 9) Chrome/145', 5)).toBe('android');
    expect(deviceOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/145', 10)).toBe('computer');
  });
});
