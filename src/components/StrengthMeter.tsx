import { Check, Minus } from '@phosphor-icons/react';
import type { StrengthCategory, StrengthReport } from '../lib/strengthAnalyzer';

interface StrengthMeterProps {
  report: StrengthReport | null;
}

const CATEGORY_STYLES: Record<StrengthCategory, { color: string; bg: string; border: string }> = {
  Weak: {
    color: '#ff453a',
    bg: 'rgba(255, 69, 58, 0.16)',
    border: 'rgba(255, 69, 58, 0.36)',
  },
  Fair: {
    color: '#ff9f0a',
    bg: 'rgba(255, 159, 10, 0.16)',
    border: 'rgba(255, 159, 10, 0.36)',
  },
  Good: {
    color: '#ffd60a',
    bg: 'rgba(255, 214, 10, 0.15)',
    border: 'rgba(255, 214, 10, 0.35)',
  },
  Strong: {
    color: '#30d158',
    bg: 'rgba(48, 209, 88, 0.15)',
    border: 'rgba(48, 209, 88, 0.35)',
  },
  'Very Strong': {
    color: '#30d158',
    bg: 'rgba(48, 209, 88, 0.18)',
    border: 'rgba(48, 209, 88, 0.42)',
  },
};

export function StrengthMeter({ report }: StrengthMeterProps) {
  if (!report) return null;

  const style = CATEGORY_STYLES[report.category];

  const checkItems = [
    { key: 'lower', label: 'Lowercase', pass: report.checks.hasLowercase },
    { key: 'upper', label: 'Uppercase', pass: report.checks.hasUppercase },
    { key: 'num', label: 'Numbers', pass: report.checks.hasNumber },
    { key: 'spec', label: 'Symbols', pass: report.checks.hasSpecial },
    { key: 'len', label: '12+ Characters', pass: report.checks.hasMinLength },
    { key: 'salt', label: 'Trailing Salt', pass: report.checks.hasSalt },
  ];

  return (
    <section className="glass-card" aria-label="Password strength analysis">
      <div className="strength-top">
        <span
          className="strength-badge"
          style={{
            color: style.color,
            backgroundColor: style.bg,
            border: `1px solid ${style.border}`,
          }}
        >
          {report.category}
        </span>

        <div className="strength-metrics">
          <span>
            Entropy: <strong className="tabular">{report.entropyBits} bits</strong>
          </span>
          <span>
            Crack est.: <strong>{report.crackTimeLabel}</strong>
          </span>
        </div>
      </div>

      <div
        className="meter-track"
        role="progressbar"
        aria-valuenow={report.score}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="meter-fill"
          style={{
            width: `${report.score}%`,
            backgroundColor: style.color,
          }}
        />
      </div>

      <div className="checks-grid">
        {checkItems.map((item) => (
          <div key={item.key} className={`check-row ${item.pass ? 'pass' : ''}`}>
            <span className="check-indicator" aria-hidden="true">
              {item.pass ? <Check size={12} weight="bold" /> : <Minus size={12} weight="bold" />}
            </span>
            <span className="check-label">{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
