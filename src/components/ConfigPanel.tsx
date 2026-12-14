import {
  ArrowCounterClockwise,
  CaretDown,
  CaretUp,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import {
  DEFAULT_PASSWORD_CONFIG,
  MIN_PASSWORD_LENGTH,
  enforceMinimumPasswordLength,
  getEffectiveSaltLength,
  type AutoSaltCharset,
  type PasswordConfig,
  type SeparatorOption,
} from '../lib/passwordGenerator';

interface ConfigPanelProps {
  config: PasswordConfig;
  batchSize: number;
  isStrongCompliant: boolean;
  onChange: (next: PasswordConfig) => void;
  onBatchSizeChange: (count: number) => void;
}

const SEPARATOR_OPTIONS: { value: SeparatorOption; label: string; glyph?: string }[] = [
  { value: '', label: 'Direct' },
  { value: '-', label: 'Hyphen', glyph: '-' },
  { value: '_', label: 'Underscore', glyph: '_' },
  { value: '.', label: 'Dot', glyph: '.' },
];

const AUTO_SALT_CHARSETS: { value: AutoSaltCharset; label: string }[] = [
  { value: 'alphanumeric', label: 'Alphanumeric' },
  { value: 'hex', label: 'Hex' },
  { value: 'mixed', label: 'Full Mixed' },
];

const MIN_SEG = 1;
const MAX_SEG = 24;

export function ConfigPanel({
  config,
  batchSize,
  isStrongCompliant,
  onChange,
  onBatchSizeChange,
}: ConfigPanelProps) {
  const update = <K extends keyof PasswordConfig>(key: K, value: PasswordConfig[K]) => {
    onChange(enforceMinimumPasswordLength({ ...config, [key]: value }));
  };

  const baseLength = config.segment1Length + config.segment2Length + config.segment3Length;
  const effectiveSaltLength = getEffectiveSaltLength(config);
  const totalLength = baseLength + effectiveSaltLength;

  const enabledPoolCount = [
    config.includeLowercase,
    config.includeUppercase,
    config.includeNumbers,
    config.includeSpecial,
  ].filter(Boolean).length;

  const togglePool = (
    key: 'includeLowercase' | 'includeUppercase' | 'includeNumbers' | 'includeSpecial'
  ) => {
    if (config[key] && enabledPoolCount <= 1) {
      return;
    }
    update(key, !config[key]);
  };

  const getMinForSegment = (key: 'segment1Length' | 'segment2Length' | 'segment3Length') => {
    const otherTotal = totalLength - config[key];
    return Math.max(MIN_SEG, MIN_PASSWORD_LENGTH - otherTotal);
  };

  const clampSegment = (
    key: 'segment1Length' | 'segment2Length' | 'segment3Length',
    raw: string,
    fallback: number
  ) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return fallback;
    const minAllowed = getMinForSegment(key);
    return Math.max(minAllowed, Math.min(MAX_SEG, parsed));
  };

  const stepSegment = (
    key: 'segment1Length' | 'segment2Length' | 'segment3Length',
    delta: number
  ) => {
    const minAllowed = getMinForSegment(key);
    const next = Math.max(minAllowed, Math.min(MAX_SEG, config[key] + delta));
    if (next !== config[key]) {
      update(key, next);
    }
  };

  const resetSegments = () => {
    onChange({
      ...config,
      segment1Length: DEFAULT_PASSWORD_CONFIG.segment1Length,
      segment2Length: DEFAULT_PASSWORD_CONFIG.segment2Length,
      segment3Length: DEFAULT_PASSWORD_CONFIG.segment3Length,
      separator: DEFAULT_PASSWORD_CONFIG.separator,
    });
  };

  const segmentFields: {
    id: string;
    key: 'segment1Length' | 'segment2Length' | 'segment3Length';
    label: string;
    defaultVal: number;
    colorClass: string;
  }[] = [
    { id: 'seg1-len', key: 'segment1Length', label: 'Seg 1', defaultVal: 6, colorClass: 'seg-1' },
    { id: 'seg2-len', key: 'segment2Length', label: 'Seg 2', defaultVal: 4, colorClass: 'seg-2' },
    { id: 'seg3-len', key: 'segment3Length', label: 'Seg 3', defaultVal: 2, colorClass: 'seg-3' },
  ];

  return (
    <section className="glass-card" aria-label="Password configuration">
      <div className="card-header">
        <h2 className="card-title">
          <SlidersHorizontal size={17} weight="duotone" />
          Structure &amp; Salt Controls
        </h2>
        <button type="button" className="btn btn-ghost" onClick={resetSegments}>
          <ArrowCounterClockwise size={13} weight="bold" />
          Reset 6-4-2
        </button>
      </div>

      {/* Segment Lengths */}
      <div className="config-section">
        <div className="section-label-row">
          <span className="section-label">Concatenated Segments</span>
          <span className="card-subtitle tabular">
            Base {baseLength} chars · Min {MIN_PASSWORD_LENGTH} total
          </span>
        </div>

        <div className="segments-grid">
          {segmentFields.map((seg) => {
            const val = config[seg.key];
            const minForThisSeg = getMinForSegment(seg.key);
            return (
              <div key={seg.key} className="seg-input-card">
                <label htmlFor={seg.id} className={seg.colorClass}>
                  <span>{seg.label}</span>
                  <span className="tabular">{seg.defaultVal}</span>
                </label>

                <div className="stepper-field">
                  <input
                    id={seg.id}
                    className="stepper-input tabular"
                    type="number"
                    min={minForThisSeg}
                    max={MAX_SEG}
                    value={val}
                    onChange={(e) =>
                      update(seg.key, clampSegment(seg.key, e.target.value, seg.defaultVal))
                    }
                  />
                  <div className="stepper-arrows" aria-label={`Adjust ${seg.label} length`}>
                    <button
                      type="button"
                      className="stepper-arrow-btn"
                      onClick={() => stepSegment(seg.key, 1)}
                      disabled={val >= MAX_SEG}
                      aria-label={`Increase ${seg.label}`}
                    >
                      <CaretUp size={10} weight="bold" />
                    </button>
                    <button
                      type="button"
                      className="stepper-arrow-btn"
                      onClick={() => stepSegment(seg.key, -1)}
                      disabled={val <= minForThisSeg}
                      aria-label={`Decrease ${seg.label}`}
                    >
                      <CaretDown size={10} weight="bold" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Delimiter */}
      <div className="config-section">
        <div className="section-label-row">
          <span className="section-label">Segment Delimiter</span>
        </div>
        <div className="segmented-control">
          {SEPARATOR_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              className={`segment-btn ${config.separator === opt.value ? 'active' : ''}`}
              onClick={() => update('separator', opt.value)}
            >
              {opt.label}
              {opt.glyph && <span className="seg-glyph">{opt.glyph}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Character Classes */}
      <div className="config-section">
        <div className="section-label-row">
          <span className="section-label">Character Classes</span>
          <span className="card-subtitle">All 4 required for Strong</span>
        </div>

        <div className="toggle-grid">
          <label className={`toggle-item ${config.includeLowercase ? 'checked' : ''}`}>
            <span>
              Lowercase
              <span className="toggle-sub">a to z</span>
            </span>
            <input
              type="checkbox"
              className="mac-switch"
              checked={config.includeLowercase}
              onChange={() => togglePool('includeLowercase')}
            />
          </label>

          <label className={`toggle-item ${config.includeUppercase ? 'checked' : ''}`}>
            <span>
              Uppercase
              <span className="toggle-sub">A to Z</span>
            </span>
            <input
              type="checkbox"
              className="mac-switch"
              checked={config.includeUppercase}
              onChange={() => togglePool('includeUppercase')}
            />
          </label>

          <label className={`toggle-item ${config.includeNumbers ? 'checked' : ''}`}>
            <span>
              Numbers
              <span className="toggle-sub">0 to 9</span>
            </span>
            <input
              type="checkbox"
              className="mac-switch"
              checked={config.includeNumbers}
              onChange={() => togglePool('includeNumbers')}
            />
          </label>

          <label className={`toggle-item ${config.includeSpecial ? 'checked' : ''}`}>
            <span>
              Special
              <span className="toggle-sub">!@#$%^&amp;*</span>
            </span>
            <input
              type="checkbox"
              className="mac-switch"
              checked={config.includeSpecial}
              onChange={() => togglePool('includeSpecial')}
            />
          </label>
        </div>

        <label
          className={`toggle-item ${config.excludeAmbiguous ? 'checked' : ''}`}
          style={{ marginTop: '0.55rem' }}
        >
          <span>
            Exclude ambiguous characters
            <span className="toggle-sub">Avoids 0, O, 1, l, I</span>
          </span>
          <input
            type="checkbox"
            className="mac-switch"
            checked={config.excludeAmbiguous}
            onChange={() => update('excludeAmbiguous', !config.excludeAmbiguous)}
          />
        </label>
      </div>

      {/* Trailing Salt */}
      <div className="config-section">
        <div className="section-label-row">
          <span className="section-label">Trailing Salt</span>
          <span className="card-subtitle">Appended last</span>
        </div>

        <div className="segmented-control">
          <button
            type="button"
            className={`segment-btn ${config.saltMode === 'auto' ? 'active' : ''}`}
            onClick={() => update('saltMode', 'auto')}
          >
            Auto Salt
          </button>
          <button
            type="button"
            className={`segment-btn ${config.saltMode === 'custom' ? 'active' : ''}`}
            onClick={() => update('saltMode', 'custom')}
          >
            Custom Salt
          </button>
        </div>

        {config.saltMode === 'auto' ? (
          <div className="salt-controls">
            <div className="field-row">
              <label htmlFor="auto-salt-len">
                <span>Salt length</span>
                <strong className="tabular seg-salt">{config.autoSaltLength} chars</strong>
              </label>
              <input
                id="auto-salt-len"
                className="range-input"
                type="range"
                min={2}
                max={16}
                value={config.autoSaltLength}
                onChange={(e) => update('autoSaltLength', parseInt(e.target.value, 10))}
              />
            </div>

            <div className="field-row">
              <label>
                <span>Salt character set</span>
              </label>
              <div className="segmented-control">
                {AUTO_SALT_CHARSETS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`segment-btn ${config.autoSaltCharset === item.value ? 'active' : ''}`}
                    onClick={() => update('autoSaltCharset', item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="salt-controls">
            <div className="field-row">
              <label htmlFor="custom-salt-input">
                <span>Custom salt value</span>
                <span className="card-subtitle">Appended to end</span>
              </label>
              <input
                id="custom-salt-input"
                type="text"
                className="text-input tabular"
                placeholder="e.g. prod2026 or mySalt!"
                value={config.customSalt}
                onChange={(e) => update('customSalt', e.target.value)}
                maxLength={64}
              />
            </div>

            <label className={`toggle-item ${config.hashCustomSalt ? 'checked' : ''}`}>
              <span>
                Derive salted SHA-256 suffix
                <span className="toggle-sub">
                  Hashes base + custom salt into compact hex
                </span>
              </span>
              <input
                type="checkbox"
                className="mac-switch"
                checked={config.hashCustomSalt}
                onChange={() => update('hashCustomSalt', !config.hashCustomSalt)}
              />
            </label>

            {config.hashCustomSalt && (
              <div className="field-row">
                <label htmlFor="hash-salt-len">
                  <span>Derived suffix length</span>
                  <strong className="tabular seg-salt">
                    {config.customSaltHashLength} hex chars
                  </strong>
                </label>
                <input
                  id="hash-salt-len"
                  className="range-input"
                  type="range"
                  min={4}
                  max={16}
                  value={config.customSaltHashLength}
                  onChange={(e) => update('customSaltHashLength', parseInt(e.target.value, 10))}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Batch Size */}
      <div className="config-section">
        <div className="section-label-row">
          <span className="section-label">Batch Generation</span>
          <span className="card-subtitle tabular">
            {batchSize === 1 ? '1 password' : `${batchSize} passwords`}
          </span>
        </div>
        <div className="segmented-control">
          {[1, 5, 10].map((count) => (
            <button
              key={count}
              type="button"
              className={`segment-btn ${batchSize === count ? 'active' : ''}`}
              onClick={() => onBatchSizeChange(count)}
            >
              {count === 1 ? 'Single' : `Batch ${count}`}
            </button>
          ))}
        </div>
      </div>

      {!isStrongCompliant && (
        <p className="warning-banner" role="alert">
          Current settings produce a password below the <strong>Strong</strong> threshold. Enable
          all 4 character classes and keep total length at least 12 characters.
        </p>
      )}
    </section>
  );
}
