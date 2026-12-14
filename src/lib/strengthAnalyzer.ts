import type { GeneratedPassword } from './passwordGenerator';

export type StrengthCategory = 'Weak' | 'Fair' | 'Good' | 'Strong' | 'Very Strong';

export interface StrengthChecks {
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  hasMinLength: boolean;
  hasSalt: boolean;
}

export interface StrengthReport {
  category: StrengthCategory;
  score: number; // 0 - 100
  entropyBits: number;
  poolSize: number;
  length: number;
  crackTimeLabel: string;
  checks: StrengthChecks;
  isStrongCompliant: boolean;
}

const LOWER_RE = /[a-z]/;
const UPPER_RE = /[A-Z]/;
const DIGIT_RE = /[0-9]/;
const SPECIAL_RE = /[^a-zA-Z0-9]/;

function formatCrackTime(entropyBits: number): string {
  // Assume an aggressive offline GPU cluster doing 10^10 guesses/second (~2^33.22 guesses/sec)
  // Average time to crack is half the keyspace => 2^(entropyBits - 1) / 10^10 seconds
  const log10GuessesPerSec = 10;
  const log10Seconds = (entropyBits - 1) * Math.LOG10E * Math.LN2 - log10GuessesPerSec;

  if (log10Seconds < 0) return 'Instant';
  const seconds = Math.pow(10, Math.min(log10Seconds, 300));

  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} sec`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} hrs`;
  const days = hours / 24;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365.25;
  if (years < 1_000) return `${Math.round(years).toLocaleString()} yrs`;
  if (years < 1_000_000) return `${Math.round(years / 1_000).toLocaleString()}K yrs`;
  if (years < 1_000_000_000) return `${Math.round(years / 1_000_000).toLocaleString()}M yrs`;
  if (years < 1_000_000_000_000) return `${Math.round(years / 1_000_000_000).toLocaleString()}B yrs`;
  return 'Trillions+ yrs';
}

/**
 * Evaluates password strength using effective character-pool entropy and strict class checks.
 */
export function analyzePasswordStrength(
  input: string | GeneratedPassword,
  hasSaltOverride?: boolean
): StrengthReport {
  const value = typeof input === 'string' ? input : input.value;
  const hasSalt =
    hasSaltOverride ??
    (typeof input === 'string' ? false : input.segments.salt.length > 0);

  const hasLowercase = LOWER_RE.test(value);
  const hasUppercase = UPPER_RE.test(value);
  const hasNumber = DIGIT_RE.test(value);
  const hasSpecial = SPECIAL_RE.test(value);
  const length = value.length;
  const hasMinLength = length >= 12;

  let poolSize = 0;
  if (hasLowercase) poolSize += 26;
  if (hasUppercase) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSpecial) poolSize += 26;

  // Compute entropy bits based on effective alphabet size
  const rawEntropy = poolSize > 0 && length > 0 ? length * Math.log2(poolSize) : 0;
  const entropyBits = Math.round(rawEntropy * 10) / 10;

  const classCount = [hasLowercase, hasUppercase, hasNumber, hasSpecial].filter(Boolean).length;

  let category: StrengthCategory;
  if (entropyBits >= 85 && classCount === 4 && hasMinLength && hasSalt) {
    category = 'Very Strong';
  } else if (entropyBits >= 68 && classCount >= 4 && hasMinLength) {
    category = 'Strong';
  } else if (entropyBits >= 50 && classCount >= 3 && length >= 10) {
    category = 'Good';
  } else if (entropyBits >= 35 && length >= 8) {
    category = 'Fair';
  } else {
    category = 'Weak';
  }

  // Normalize score 0-100 based on entropy (capped around 110 bits) + class diversity
  const entropyScore = Math.min(80, (entropyBits / 105) * 80);
  const classScore = classCount * 4;
  const saltScore = hasSalt ? 4 : 0;
  const score = Math.min(100, Math.round(entropyScore + classScore + saltScore));

  return {
    category,
    score,
    entropyBits,
    poolSize,
    length,
    crackTimeLabel: formatCrackTime(entropyBits),
    checks: {
      hasLowercase,
      hasUppercase,
      hasNumber,
      hasSpecial,
      hasMinLength,
      hasSalt,
    },
    isStrongCompliant: category === 'Strong' || category === 'Very Strong',
  };
}
