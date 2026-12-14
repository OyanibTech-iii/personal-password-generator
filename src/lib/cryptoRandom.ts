/**
 * Cryptographically secure random utilities backed by the Web Crypto API.
 * Uses rejection sampling to eliminate modulo bias.
 */

function getCrypto(): Crypto {
  if (typeof globalThis.crypto === 'undefined' || typeof globalThis.crypto.getRandomValues !== 'function') {
    throw new Error('Web Crypto API (crypto.getRandomValues) is unavailable in this environment.');
  }
  return globalThis.crypto;
}

/**
 * Returns a uniformly distributed random integer in [0, max).
 */
export function getSecureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) {
    throw new RangeError(`max must be a positive integer, received ${max}`);
  }
  if (max === 1) {
    return 0;
  }

  const cryptoApi = getCrypto();
  const maxUint32 = 0x100000000; // 2^32
  const limit = Math.floor(maxUint32 / max) * max;
  const buffer = new Uint32Array(1);

  while (true) {
    cryptoApi.getRandomValues(buffer);
    const value = buffer[0];
    if (value < limit) {
      return value % max;
    }
  }
}

/**
 * Picks a single uniformly random character from the given charset string.
 */
export function pickRandomChar(charset: string): string {
  if (charset.length === 0) {
    throw new Error('Cannot pick a random character from an empty charset.');
  }
  return charset[getSecureRandomInt(charset.length)];
}

/**
 * Returns `count` uniformly sampled characters from `charset`.
 */
export function randomCharsFromPool(charset: string, count: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    result.push(pickRandomChar(charset));
  }
  return result;
}

/**
 * Returns a new array shuffled using cryptographically secure Fisher-Yates.
 */
export function secureShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Computes a lowercase hexadecimal SHA-256 digest of the input string.
 */
export async function sha256Hex(input: string): Promise<string> {
  const cryptoApi = getCrypto();
  if (!cryptoApi.subtle) {
    throw new Error('Web Crypto SubtleCrypto API is unavailable in this environment.');
  }
  const encoded = new TextEncoder().encode(input);
  const digest = await cryptoApi.subtle.digest('SHA-256', encoded);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generates a compact unique identifier for UI lists.
 */
export function generateId(): string {
  const cryptoApi = getCrypto();
  if (typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
