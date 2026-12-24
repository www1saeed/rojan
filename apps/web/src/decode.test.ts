import { expect, it } from 'vitest';
import { decodeCalendarFile } from './decode';

const utf8 = (text: string) => new TextEncoder().encode(text);

it('reads UTF-8, with or without a byte order mark', () => {
  expect(decodeCalendarFile(utf8('SUMMARY:Köln روژان\r\nEND:X\n'))).toBe(
    'SUMMARY:Köln روژان\r\nEND:X\n',
  );
  expect(decodeCalendarFile(utf8('\ufeffBEGIN'))).toBe('BEGIN');
});

it('joins lines that were broken within a character', () => {
  const [first, second] = utf8('ö');
  const bytes = [...utf8('K'), first!, 13, 10, 32, second!, ...utf8('ln\n\tx\r\ny')];
  expect(decodeCalendarFile(new Uint8Array(bytes))).toBe('Kölnx\r\ny');
});

it('rejects other encodings instead of losing letters', () => {
  expect(decodeCalendarFile(new Uint8Array([75, 0xf6, 108, 110]))).toBeUndefined();
  expect(decodeCalendarFile(new Uint8Array([0xff, 0xfe, 66, 0]))).toBeUndefined();
});
