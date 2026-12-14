import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PASSWORD_CONFIG,
  MIN_PASSWORD_LENGTH,
  generatePassword,
  generatePasswordBatch,
  type PasswordConfig,
} from '../passwordGenerator';
import { analyzePasswordStrength } from '../strengthAnalyzer';

describe('passwordGenerator (6 + 4 + 2 + salt)', () => {
  it('generates default 6 + 4 + 2 + 4 auto-salt directly concatenated without separators', async () => {
    const result = await generatePassword(DEFAULT_PASSWORD_CONFIG);

    expect(result.segments.segment1).toHaveLength(6);
    expect(result.segments.segment2).toHaveLength(4);
    expect(result.segments.segment3).toHaveLength(2);
    expect(result.segments.salt).toHaveLength(4);
    expect(result.separator).toBe('');

    const expectedConcat =
      result.segments.segment1 +
      result.segments.segment2 +
      result.segments.segment3 +
      result.segments.salt;

    expect(result.value).toBe(expectedConcat);
    expect(result.value).toHaveLength(16);
  });

  it('strictly guarantees lowercase, uppercase, numbers, and special characters across 1,000 runs', async () => {
    const seen = new Set<string>();

    for (let i = 0; i < 1000; i++) {
      const result = await generatePassword(DEFAULT_PASSWORD_CONFIG, seen);
      const base =
        result.segments.segment1 + result.segments.segment2 + result.segments.segment3;

      expect(base).toHaveLength(12);
      expect(/[a-z]/.test(base)).toBe(true);
      expect(/[A-Z]/.test(base)).toBe(true);
      expect(/[0-9]/.test(base)).toBe(true);
      expect(/[^a-zA-Z0-9]/.test(base)).toBe(true);

      const strength = analyzePasswordStrength(result);
      expect(strength.isStrongCompliant).toBe(true);
      expect(['Strong', 'Very Strong']).toContain(strength.category);
    }

    expect(seen.size).toBe(1000);
  });

  it('supports optional delimiters between segments and trailing salt', async () => {
    const config: PasswordConfig = {
      ...DEFAULT_PASSWORD_CONFIG,
      separator: '-',
    };
    const result = await generatePassword(config);

    const parts = result.value.split('-');
    // Note: special chars may include '-', so verify exact reconstruction from segments
    expect(result.value).toBe(
      `${result.segments.segment1}-${result.segments.segment2}-${result.segments.segment3}-${result.segments.salt}`
    );
    expect(parts.length).toBeGreaterThanOrEqual(4);
  });

  it('supports custom raw trailing salt appended at the end', async () => {
    const config: PasswordConfig = {
      ...DEFAULT_PASSWORD_CONFIG,
      saltMode: 'custom',
      customSalt: 'MySalt#99',
      hashCustomSalt: false,
    };
    const result = await generatePassword(config);

    expect(result.segments.salt).toBe('MySalt#99');
    expect(result.saltHashed).toBe(false);
    expect(result.value.endsWith('MySalt#99')).toBe(true);
  });

  it('supports SHA-256 derived custom trailing salt', async () => {
    const config: PasswordConfig = {
      ...DEFAULT_PASSWORD_CONFIG,
      saltMode: 'custom',
      customSalt: 'production-app',
      hashCustomSalt: true,
      customSaltHashLength: 8,
    };
    const result = await generatePassword(config);

    expect(result.saltHashed).toBe(true);
    expect(result.segments.salt).toHaveLength(8);
    expect(/^[0-9a-f]{8}$/.test(result.segments.salt)).toBe(true);
    expect(result.value.endsWith(result.segments.salt)).toBe(true);
  });

  it('excludes ambiguous characters (0, O, 1, l, I) when enabled', async () => {
    const config: PasswordConfig = {
      ...DEFAULT_PASSWORD_CONFIG,
      excludeAmbiguous: true,
      autoSaltCharset: 'alphanumeric',
    };

    for (let i = 0; i < 100; i++) {
      const result = await generatePassword(config);
      expect(/[0O1lI]/.test(result.value)).toBe(false);
    }
  });

  it('supports hex and mixed auto salt charsets and custom segment lengths', async () => {
    const hexConfig: PasswordConfig = {
      ...DEFAULT_PASSWORD_CONFIG,
      segment1Length: 8,
      segment2Length: 5,
      segment3Length: 3,
      autoSaltCharset: 'hex',
      autoSaltLength: 6,
    };
    const result = await generatePassword(hexConfig);

    expect(result.segments.segment1).toHaveLength(8);
    expect(result.segments.segment2).toHaveLength(5);
    expect(result.segments.segment3).toHaveLength(3);
    expect(result.segments.salt).toHaveLength(6);
    expect(/^[0-9a-f]{6}$/.test(result.segments.salt)).toBe(true);
    expect(result.value).toHaveLength(22);
  });

  it('generates batches of strictly unique passwords', async () => {
    const batch = await generatePasswordBatch(DEFAULT_PASSWORD_CONFIG, 25);
    const values = new Set(batch.map((item) => item.value));

    expect(batch).toHaveLength(25);
    expect(values.size).toBe(25);
  });

  it('enforces a strict minimum length of 8 characters even with tiny segments and empty custom salt', async () => {
    const tinyConfig: PasswordConfig = {
      ...DEFAULT_PASSWORD_CONFIG,
      segment1Length: 1,
      segment2Length: 1,
      segment3Length: 1,
      saltMode: 'custom',
      customSalt: '',
    };

    const result = await generatePassword(tinyConfig);
    expect(result.value.length).toBeGreaterThanOrEqual(MIN_PASSWORD_LENGTH);
    expect(result.value).toHaveLength(8);
  });

  it('enforces a strict minimum length of 8 characters with tiny segments and short auto salt', async () => {
    const tinyAutoConfig: PasswordConfig = {
      ...DEFAULT_PASSWORD_CONFIG,
      segment1Length: 1,
      segment2Length: 1,
      segment3Length: 1,
      saltMode: 'auto',
      autoSaltLength: 2,
    };

    const result = await generatePassword(tinyAutoConfig);
    expect(result.value.length).toBeGreaterThanOrEqual(MIN_PASSWORD_LENGTH);
    expect(result.value).toHaveLength(8);
  });
});
