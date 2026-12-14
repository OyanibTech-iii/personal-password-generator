import type { MouseEvent } from 'react';
import {
  ArrowsClockwise,
  Check,
  Copy,
  Eye,
  EyeSlash,
  Sparkle,
} from '@phosphor-icons/react';
import type { GeneratedPassword } from '../lib/passwordGenerator';

interface PasswordDisplayProps {
  password: GeneratedPassword | null;
  masked: boolean;
  copied: boolean;
  batchSize: number;
  onToggleMask: () => void;
  onCopy: (triggerEl: HTMLElement) => void;
  onRegenerate: (triggerEl: HTMLElement) => void;
  onGenerateBatch: (triggerEl: HTMLElement) => void;
}

export function PasswordDisplay({
  password,
  masked,
  copied,
  batchSize,
  onToggleMask,
  onCopy,
  onRegenerate,
  onGenerateBatch,
}: PasswordDisplayProps) {
  const handleCopyClick = (event: MouseEvent<HTMLButtonElement>) => {
    onCopy(event.currentTarget);
  };

  const handleRegenerateClick = (event: MouseEvent<HTMLButtonElement>) => {
    onRegenerate(event.currentTarget);
  };

  const handleBatchClick = (event: MouseEvent<HTMLButtonElement>) => {
    onGenerateBatch(event.currentTarget);
  };

  const renderPasswordValue = () => {
    if (!password) return <span className="seg-sep">Generating...</span>;
    if (masked) {
      return <span className="tabular">{'•'.repeat(password.value.length)}</span>;
    }

    const { segment1, segment2, segment3, salt } = password.segments;
    const sep = password.separator;

    return (
      <span className="tabular">
        <span className="seg-1" title="Segment 1">
          {segment1}
        </span>
        {sep && <span className="seg-sep">{sep}</span>}
        <span className="seg-2" title="Segment 2">
          {segment2}
        </span>
        {sep && <span className="seg-sep">{sep}</span>}
        <span className="seg-3" title="Segment 3">
          {segment3}
        </span>
        {salt && (
          <>
            {sep && <span className="seg-sep">{sep}</span>}
            <span className="seg-salt" title="Trailing Salt">
              {salt}
            </span>
          </>
        )}
      </span>
    );
  };

  return (
    <section className="glass-card" aria-label="Generated password">
      <div className="card-header">
        <h2 className="card-title">Generated Strong Password</h2>
        {password && (
          <span className="card-subtitle tabular">
            {password.value.length} chars total
          </span>
        )}
      </div>

      <div className="password-vault-box">
        <div className="password-value" data-testid="password-output">
          {renderPasswordValue()}
        </div>

        <div className="password-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleMask}
            title={masked ? 'Show password' : 'Hide password'}
            aria-label={masked ? 'Show password' : 'Hide password'}
          >
            {masked ? <Eye size={18} weight="regular" /> : <EyeSlash size={18} weight="regular" />}
          </button>
          <button
            type="button"
            className={`icon-btn ${copied ? 'active' : ''}`}
            onClick={handleCopyClick}
            title="Copy password"
            aria-label="Copy password"
          >
            {copied ? <Check size={18} weight="bold" /> : <Copy size={18} weight="regular" />}
          </button>
        </div>
      </div>

      {password && (
        <div className="segment-breakdown" aria-label="Password structure breakdown">
          <div className="segment-cell c1">
            <div className="segment-cell-head">
              <span className="segment-cell-label">Seg 1</span>
              <span className="segment-cell-len tabular">{password.segments.segment1.length}</span>
            </div>
            <div className="segment-cell-val tabular">
              {masked ? '•'.repeat(password.segments.segment1.length) : password.segments.segment1}
            </div>
          </div>

          <div className="segment-cell c2">
            <div className="segment-cell-head">
              <span className="segment-cell-label">Seg 2</span>
              <span className="segment-cell-len tabular">{password.segments.segment2.length}</span>
            </div>
            <div className="segment-cell-val tabular">
              {masked ? '•'.repeat(password.segments.segment2.length) : password.segments.segment2}
            </div>
          </div>

          <div className="segment-cell c3">
            <div className="segment-cell-head">
              <span className="segment-cell-label">Seg 3</span>
              <span className="segment-cell-len tabular">{password.segments.segment3.length}</span>
            </div>
            <div className="segment-cell-val tabular">
              {masked ? '•'.repeat(password.segments.segment3.length) : password.segments.segment3}
            </div>
          </div>

          <div className="segment-cell csalt">
            <div className="segment-cell-head">
              <span className="segment-cell-label">
                {password.saltMode === 'auto'
                  ? 'Auto Salt'
                  : password.saltHashed
                    ? 'SHA-256 Salt'
                    : 'Custom Salt'}
              </span>
              <span className="segment-cell-len tabular">{password.segments.salt.length}</span>
            </div>
            <div className="segment-cell-val tabular">
              {password.segments.salt
                ? masked
                  ? '•'.repeat(password.segments.salt.length)
                  : password.segments.salt
                : 'None'}
            </div>
          </div>
        </div>
      )}

      <div className="primary-actions">
        <button type="button" className="btn btn-primary" onClick={handleRegenerateClick}>
          <ArrowsClockwise size={17} weight="bold" />
          Generate Unique Password
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleCopyClick}>
          {copied ? <Check size={16} weight="bold" /> : <Copy size={16} weight="regular" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        {batchSize > 1 && (
          <button type="button" className="btn btn-secondary" onClick={handleBatchClick}>
            <Sparkle size={16} weight="duotone" />
            Generate {batchSize}
          </button>
        )}
      </div>
    </section>
  );
}
