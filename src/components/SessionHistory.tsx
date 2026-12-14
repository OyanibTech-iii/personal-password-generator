import { useState, type MouseEvent } from 'react';
import { Check, Copy, Trash } from '@phosphor-icons/react';
import type { GeneratedPassword } from '../lib/passwordGenerator';
import { analyzePasswordStrength } from '../lib/strengthAnalyzer';
import {
  DeleteConfirmPopover,
  getAnchorCoords,
  type AnchorCoords,
} from './ActionPopovers';

interface SessionHistoryProps {
  items: GeneratedPassword[];
  copiedId: string | null;
  masked: boolean;
  onCopyItem: (item: GeneratedPassword, triggerEl: HTMLElement) => void;
  onSelectItem: (item: GeneratedPassword) => void;
  onDeleteItem: (item: GeneratedPassword) => void;
  onClearAll: () => void;
}

type PendingDelete =
  | { type: 'all'; anchor: AnchorCoords }
  | { type: 'item'; item: GeneratedPassword; anchor: AnchorCoords };

export function SessionHistory({
  items,
  copiedId,
  masked,
  onCopyItem,
  onSelectItem,
  onDeleteItem,
  onClearAll,
}: SessionHistoryProps) {
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  const openClearPopover = (event: MouseEvent<HTMLButtonElement>) => {
    setPendingDelete({
      type: 'all',
      anchor: getAnchorCoords(event.currentTarget),
    });
  };

  const openItemDeletePopover = (
    item: GeneratedPassword,
    event: MouseEvent<HTMLButtonElement>
  ) => {
    setPendingDelete({
      type: 'item',
      item,
      anchor: getAnchorCoords(event.currentTarget),
    });
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.type === 'all') {
      onClearAll();
    } else {
      onDeleteItem(pendingDelete.item);
    }
    setPendingDelete(null);
  };

  return (
    <section className="glass-card" aria-label="Unique session history">
      <div className="card-header">
        <h2 className="card-title">
          Session Vault
          <span className="count-badge tabular">{items.length}</span>
        </h2>
        {items.length > 0 && (
          <button type="button" className="btn btn-ghost" onClick={openClearPopover}>
            <Trash size={14} weight="regular" />
            Clear
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="empty-state">Generated passwords appear here for this session only.</div>
      ) : (
        <div className="history-list">
          {items.map((item) => {
            const report = analyzePasswordStrength(item);
            const isCopied = copiedId === item.id;

            return (
              <div key={item.id} className="history-item">
                <div
                  className="history-meta"
                  onClick={() => onSelectItem(item)}
                  style={{ cursor: 'pointer' }}
                  title="Click to inspect this password"
                >
                  <div className="history-pass tabular">
                    {masked ? '•'.repeat(item.value.length) : item.value}
                  </div>
                  <div className="history-tags">
                    <span
                      className="mini-badge"
                      style={{
                        color: report.isStrongCompliant ? '#30d158' : '#ffd60a',
                        backgroundColor: report.isStrongCompliant
                          ? 'rgba(48, 209, 88, 0.16)'
                          : 'rgba(255, 214, 10, 0.15)',
                      }}
                    >
                      {report.category}
                    </span>
                    <span className="tabular">{report.entropyBits} bits</span>
                  </div>
                </div>

                <div className="history-actions">
                  <button
                    type="button"
                    className={`icon-btn icon-btn-sm ${isCopied ? 'active' : ''}`}
                    onClick={(event) => onCopyItem(item, event.currentTarget)}
                    title="Copy password"
                    aria-label="Copy password"
                  >
                    {isCopied ? (
                      <Check size={15} weight="bold" />
                    ) : (
                      <Copy size={15} weight="regular" />
                    )}
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm icon-btn-danger"
                    onClick={(event) => openItemDeletePopover(item, event)}
                    title="Delete password"
                    aria-label="Delete password"
                  >
                    <Trash size={15} weight="regular" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeleteConfirmPopover
        anchor={pendingDelete?.anchor ?? null}
        title={
          pendingDelete?.type === 'all' ? 'Clear session vault?' : 'Delete this password?'
        }
        description={
          pendingDelete?.type === 'all'
            ? `Removes all ${items.length} saved items from this session.`
            : 'Removes this entry from your current session history.'
        }
        confirmLabel={pendingDelete?.type === 'all' ? 'Clear All' : 'Delete'}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
