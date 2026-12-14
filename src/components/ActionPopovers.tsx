import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, Sparkle, Trash } from '@phosphor-icons/react';

export interface AnchorCoords {
  top: number;
  left: number;
  bottom: number;
  width: number;
}

export function getAnchorCoords(el: HTMLElement): AnchorCoords {
  const rect = el.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left + rect.width / 2,
    bottom: rect.bottom,
    width: rect.width,
  };
}

export type StatusPopoverVariant = 'copy' | 'generate';

export interface StatusPopoverState {
  anchor: AnchorCoords;
  label: string;
  variant: StatusPopoverVariant;
}

interface StatusPopoverProps {
  popover: StatusPopoverState | null;
}

export function StatusPopover({ popover }: StatusPopoverProps) {
  if (!popover || typeof document === 'undefined') return null;

  const { anchor, label, variant } = popover;
  const clampedLeft = Math.max(115, Math.min(window.innerWidth - 115, anchor.left));
  const placeBelow = anchor.top < 64;
  const top = placeBelow ? anchor.bottom + 10 : anchor.top - 10;

  return createPortal(
    <div
      className={`glass-popover popover-status ${placeBelow ? 'pos-below' : 'pos-above'}`}
      style={{ top, left: clampedLeft }}
      role="status"
      aria-live="polite"
    >
      {variant === 'copy' ? (
        <CheckCircle size={15} weight="fill" className="popover-status-icon copy" />
      ) : (
        <Sparkle size={15} weight="fill" className="popover-status-icon generate" />
      )}
      <span>{label}</span>
    </div>,
    document.body
  );
}

interface DeleteConfirmPopoverProps {
  anchor: AnchorCoords | null;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmPopover({
  anchor,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: DeleteConfirmPopoverProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!anchor) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onCancel();
      }
    };

    const handleScroll = () => {
      onCancel();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [anchor, onCancel]);

  if (!anchor || typeof document === 'undefined') return null;

  const popoverWidth = 244;
  const halfWidth = popoverWidth / 2;
  const clampedLeft = Math.max(
    halfWidth + 12,
    Math.min(window.innerWidth - halfWidth - 12, anchor.left)
  );
  const placeBelow = anchor.top < 156;
  const top = placeBelow ? anchor.bottom + 10 : anchor.top - 10;

  return createPortal(
    <div
      ref={popoverRef}
      className={`glass-popover popover-confirm ${placeBelow ? 'pos-below' : 'pos-above'}`}
      style={{ top, left: clampedLeft, width: popoverWidth }}
      role="dialog"
      aria-label={title}
    >
      <div className="popover-confirm-head">
        <span className="popover-danger-icon" aria-hidden="true">
          <Trash size={14} weight="duotone" />
        </span>
        <div>
          <div className="popover-confirm-title">{title}</div>
          <div className="popover-confirm-desc">{description}</div>
        </div>
      </div>

      <div className="popover-confirm-actions">
        <button type="button" className="popover-btn popover-btn-cancel" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="popover-btn popover-btn-danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </div>,
    document.body
  );
}
