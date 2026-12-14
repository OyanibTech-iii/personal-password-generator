import { describe, expect, it } from 'vitest';
import { DEFAULT_PASSWORD_CONFIG, generatePassword } from '../passwordGenerator';
import { analyzePasswordStrength } from '../strengthAnalyzer';

describe('strengthAnalyzer', () => {
  it('categorizes default 6 + 4 + 2 + 4 salt passwords as Very Strong', async () => {
    const pwd = await generatePassword(DEFAULT_PASSWORD_CONFIG);
    const report = analyzePasswordStrength(pwd);

    expect(report.category).toBe('Very Strong');
    expect(report.isStrongCompliant).toBe(true);
    expect(report.entropyBits).toBeGreaterThanOrEqual(85);
    expect(report.checks).toEqual({
      hasLowercase: true,
      hasUppercase: true,
      hasNumber: true,
      hasSpecial: true,
      hasMinLength: true,
      hasSalt: true,
    });
  });

  it('categorizes a 12-char mixed password without salt as Strong', () => {
    const report = analyzePasswordStrength('aB3!xY9@kL2$', false);

    expect(report.category).toBe('Strong');
    expect(report.isStrongCompliant).toBe(true);
    expect(report.checks.hasSalt).toBe(false);
    expect(report.checks.hasMinLength).toBe(true);
  });

  it('flags short or single-class passwords as Weak', () => {
    const report = analyzePasswordStrength('abcdef', false);

    expect(report.category).toBe('Weak');
    expect(report.isStrongCompliant).toBe(false);
    expect(report.checks.hasUppercase).toBe(false);
    expect(report.checks.hasNumber).toBe(false);
    expect(report.checks.hasSpecial).toBe(false);
    expect(report.checks.hasMinLength).toBe(false);
  });
});
