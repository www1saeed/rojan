import { BACKUP_FORMAT, ENCRYPTED_VERSION } from '@rojan/event-engine';

/** As recommended by OWASP for PBKDF2 with SHA-256. Every guess of an attacker takes as long. */
const ITERATIONS = 600_000;
/** A file from elsewhere must not keep the device busy for minutes. */
const MAX_ITERATIONS = 5_000_000;
export const MIN_PASSWORD = 8;

/** A backup that only opens with its password. */
export interface LockedBackup {
  readonly iterations: number;
  readonly salt: Uint8Array<ArrayBuffer>;
  readonly iv: Uint8Array<ArrayBuffer>;
  readonly data: Uint8Array<ArrayBuffer>;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  // In parts, because a call can only have so many arguments.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}
function fromBase64(value: unknown): Uint8Array<ArrayBuffer> {
  if (typeof value !== 'string') throw new TypeError('Not a text');
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

async function keyOf(
  password: string,
  { salt, iterations }: Pick<LockedBackup, 'salt' | 'iterations'>,
): Promise<CryptoKey> {
  // The same letters can be typed in several ways, depending on the keyboard.
  const secret = new TextEncoder().encode(password.normalize('NFKC'));
  const material = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Encrypts a backup with AES-256-GCM. Apps that do not know this say that the file is too new. */
export async function lockBackup(text: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyOf(password, { salt, iterations: ITERATIONS });
  const plain = new TextEncoder().encode(text);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  const file = {
    format: BACKUP_FORMAT,
    schemaVersion: ENCRYPTED_VERSION,
    createdAt: new Date().toISOString(),
    encrypted: {
      kdf: 'PBKDF2-SHA-256',
      iterations: ITERATIONS,
      cipher: 'AES-256-GCM',
      salt: toBase64(salt),
      iv: toBase64(iv),
      data: toBase64(new Uint8Array(data)),
    },
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

/** The locked content of a file; undefined if it is another kind of file. */
export function readLocked(text: string): LockedBackup | undefined {
  try {
    const file = JSON.parse(text) as Record<string, unknown> | null;
    if (file?.format !== BACKUP_FORMAT || file.schemaVersion !== ENCRYPTED_VERSION)
      return undefined;
    const { kdf, cipher, iterations, salt, iv, data } = file.encrypted as Record<string, unknown>;
    if (kdf !== 'PBKDF2-SHA-256' || cipher !== 'AES-256-GCM') return undefined;
    if (typeof iterations !== 'number' || !Number.isInteger(iterations)) return undefined;
    if (iterations < 1 || iterations > MAX_ITERATIONS) return undefined;
    return { iterations, salt: fromBase64(salt), iv: fromBase64(iv), data: fromBase64(data) };
  } catch {
    return undefined;
  }
}

/** The backup inside; undefined if the password is wrong or somebody changed the file. */
export async function unlockBackup(
  locked: LockedBackup,
  password: string,
): Promise<string | undefined> {
  const key = await keyOf(password, locked);
  try {
    const { iv, data } = locked;
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
    return new TextDecoder().decode(plain);
  } catch {
    return undefined;
  }
}
