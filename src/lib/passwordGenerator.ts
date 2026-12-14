import {
  generateId,
  pickRandomChar,
  randomCharsFromPool,
  secureShuffle,
  sha256Hex,
} from './cryptoRandom';

export const MIN_PASSWORD_LENGTH = 8;

export const CHAR_POOLS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  special: '!@#$%^&*()-_=+[]{}|;:,.<>?',
  hex: '0123456789abcdef',
} as const;

const AMBIGUOUS_PATTERN = /[0O1lI]/g;

export type SeparatorOption = '' | '-' | '_' | '.';
export type SaltMode = 'auto' | 'custom';
export type AutoSaltCharset = 'alphanumeric' | 'hex' | 'mixed';

export interface PasswordConfig {
  segment1Length: number;
  segment2Length: number;
  segment3Length: number;
  separator: SeparatorOption;
  includeLowercase: boolean;
  includeUppercase: boolean;
  includeNumbers: boolean;
  includeSpecial: boolean;
  excludeAmbiguous: boolean;
  saltMode: SaltMode;
  autoSaltLength: number;
  autoSaltCharset: AutoSaltCharset;
  customSalt: string;
  hashCustomSalt: boolean;
  customSaltHashLength: number;
}

export interface PasswordSegments {
  segment1: string;
  segment2: string;
  segment3: string;
  salt: string;
}

export interface GeneratedPassword {
  id: string;
  value: string;
  segments: PasswordSegments;
  separator: SeparatorOption;
  saltMode: SaltMode;
  saltHashed: boolean;
  createdAt: number;
}

export const DEFAULT_PASSWORD_CONFIG: PasswordConfig = {
  segment1Length: 6,
  segment2Length: 4,
  segment3Length: 2,
  separator: '',
  includeLowercase: true,
  includeUppercase: true,
  includeNumbers: true,
  includeSpecial: true,
  excludeAmbiguous: false,
  saltMode: 'auto',
  autoSaltLength: 4,
  autoSaltCharset: 'alphanumeric',
  customSalt: '',
  hashCustomSalt: false,
  customSaltHashLength: 6,
};

function filterPool(pool: string, excludeAmbiguous: boolean): string {
  return excludeAmbiguous ? pool.replace(AMBIGUOUS_PATTERN, '') : pool;
}

function getEnabledPools(config: PasswordConfig): string[] {
  const pools: string[] = [];
  if (config.includeLowercase) {
    pools.push(filterPool(CHAR_POOLS.lowercase, config.excludeAmbiguous));
  }
  if (config.includeUppercase) {
    pools.push(filterPool(CHAR_POOLS.uppercase, config.excludeAmbiguous));
  }
  if (config.includeNumbers) {
    pools.push(filterPool(CHAR_POOLS.numbers, config.excludeAmbiguous));
  }
  if (config.includeSpecial) {
    pools.push(CHAR_POOLS.special);
  }
  if (pools.length === 0) {
    throw new Error('At least one character set must be enabled.');
  }
  return pools;
}

function getAutoSaltPool(charset: AutoSaltCharset, excludeAmbiguous: boolean): string {
  switch (charset) {
    case 'hex':
      return CHAR_POOLS.hex;
    case 'mixed':
      return (
        filterPool(CHAR_POOLS.lowercase, excludeAmbiguous) +
        filterPool(CHAR_POOLS.uppercase, excludeAmbiguous) +
        filterPool(CHAR_POOLS.numbers, excludeAmbiguous) +
        CHAR_POOLS.special
      );
    case 'alphanumeric':
    default:
      return (
        filterPool(CHAR_POOLS.lowercase, excludeAmbiguous) +
        filterPool(CHAR_POOLS.uppercase, excludeAmbiguous) +
        filterPool(CHAR_POOLS.numbers, excludeAmbiguous)
      );
  }
}

export function getEffectiveSaltLength(config: PasswordConfig): number {
  if (config.saltMode === 'auto') {
    return Math.max(1, Math.min(16, Math.floor(config.autoSaltLength)));
  }
  const trimmed = config.customSalt.trim();
  if (trimmed.length === 0) return 0;
  if (config.hashCustomSalt) {
    return Math.max(2, Math.min(16, Math.floor(config.customSaltHashLength)));
  }
  return trimmed.length;
}

export function enforceMinimumPasswordLength(config: PasswordConfig): PasswordConfig {
  const seg1 = Math.max(1, Math.floor(config.segment1Length));
  const seg2 = Math.max(1, Math.floor(config.segment2Length));
  const seg3 = Math.max(1, Math.floor(config.segment3Length));
  const saltLen = getEffectiveSaltLength(config);
  const total = seg1 + seg2 + seg3 + saltLen;

  if (total >= MIN_PASSWORD_LENGTH) {
    return {
      ...config,
      segment1Length: seg1,
      segment2Length: seg2,
      segment3Length: seg3,
    };
  }

  const deficit = MIN_PASSWORD_LENGTH - total;
  return {
    ...config,
    segment1Length: Math.min(24, seg1 + deficit),
    segment2Length: seg2,
    segment3Length: seg3,
  };
}

async function buildSingleCandidate(rawConfig: PasswordConfig): Promise<GeneratedPassword> {
  const config = enforceMinimumPasswordLength(rawConfig);
  const seg1Len = config.segment1Length;
  const seg2Len = config.segment2Length;
  const seg3Len = config.segment3Length;
  const baseLength = seg1Len + seg2Len + seg3Len;

  const activePools = getEnabledPools(config);
  const combinedPool = activePools.join('');

  // Guarantee at least one character from every active pool (when baseLength allows)
  const guaranteedChars: string[] = [];
  for (const pool of activePools) {
    if (guaranteedChars.length < baseLength) {
      guaranteedChars.push(pickRandomChar(pool));
    }
  }

  const remainingCount = Math.max(0, baseLength - guaranteedChars.length);
  const remainingChars = randomCharsFromPool(combinedPool, remainingCount);

  // Cryptographically shuffle across all base characters so no positional pattern exists
  const shuffledBase = secureShuffle([...guaranteedChars, ...remainingChars]);

  const segment1 = shuffledBase.slice(0, seg1Len).join('');
  const segment2 = shuffledBase.slice(seg1Len, seg1Len + seg2Len).join('');
  const segment3 = shuffledBase.slice(seg1Len + seg2Len, baseLength).join('');
  const baseConcat = segment1 + segment2 + segment3;

  let salt = '';
  let saltHashed = false;

  if (config.saltMode === 'auto') {
    const saltLen = Math.max(1, Math.min(16, Math.floor(config.autoSaltLength)));
    const saltPool = getAutoSaltPool(config.autoSaltCharset, config.excludeAmbiguous);
    salt = randomCharsFromPool(saltPool, saltLen).join('');
  } else {
    const trimmedCustom = config.customSalt.trim();
    if (trimmedCustom.length > 0) {
      if (config.hashCustomSalt) {
        const hashLen = Math.max(2, Math.min(16, Math.floor(config.customSaltHashLength)));
        const digest = await sha256Hex(`${baseConcat}:${trimmedCustom}`);
        salt = digest.slice(0, hashLen);
        saltHashed = true;
      } else {
        salt = trimmedCustom;
      }
    }
  }

  const parts = salt.length > 0 ? [segment1, segment2, segment3, salt] : [segment1, segment2, segment3];
  const value = parts.join(config.separator);

  return {
    id: generateId(),
    value,
    segments: {
      segment1,
      segment2,
      segment3,
      salt,
    },
    separator: config.separator,
    saltMode: config.saltMode,
    saltHashed,
    createdAt: Date.now(),
  };
}

/**
 * Generates a single structured password guaranteed unique against `seenPasswords` (if supplied).
 */
export async function generatePassword(
  config: PasswordConfig = DEFAULT_PASSWORD_CONFIG,
  seenPasswords?: Set<string>
): Promise<GeneratedPassword> {
  const maxAttempts = 50;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = await buildSingleCandidate(config);
    if (!seenPasswords || !seenPasswords.has(candidate.value)) {
      seenPasswords?.add(candidate.value);
      return candidate;
    }
  }

  throw new Error('Unable to generate a unique password within maximum attempts. Increase length or character pool.');
}

/**
 * Generates a batch of unique structured passwords.
 */
export async function generatePasswordBatch(
  config: PasswordConfig = DEFAULT_PASSWORD_CONFIG,
  count = 5,
  seenPasswords?: Set<string>
): Promise<GeneratedPassword[]> {
  const tracker = seenPasswords ?? new Set<string>();
  const results: GeneratedPassword[] = [];
  const safeCount = Math.max(1, Math.min(50, Math.floor(count)));

  for (let i = 0; i < safeCount; i++) {
    const generated = await generatePassword(config, tracker);
    results.push(generated);
  }

  return results;
}
