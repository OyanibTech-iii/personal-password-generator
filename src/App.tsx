import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PASSWORD_CONFIG,
  generatePassword,
  generatePasswordBatch,
  type GeneratedPassword,
  type PasswordConfig,
} from './lib/passwordGenerator';
import { analyzePasswordStrength } from './lib/strengthAnalyzer';
import { PasswordDisplay } from './components/PasswordDisplay';
import { StrengthMeter } from './components/StrengthMeter';
import { ConfigPanel } from './components/ConfigPanel';
import { SessionHistory } from './components/SessionHistory';
import {
  StatusPopover,
  getAnchorCoords,
  type StatusPopoverState,
  type StatusPopoverVariant,
} from './components/ActionPopovers';

export function App() {
  const [config, setConfig] = useState<PasswordConfig>(DEFAULT_PASSWORD_CONFIG);
  const [currentPassword, setCurrentPassword] = useState<GeneratedPassword | null>(null);
  const [history, setHistory] = useState<GeneratedPassword[]>([]);
  const [batchSize, setBatchSize] = useState<number>(1);
  const [masked, setMasked] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusPopover, setStatusPopover] = useState<StatusPopoverState | null>(null);

  const seenPasswordsRef = useRef<Set<string>>(new Set());
  const popoverTimerRef = useRef<number | null>(null);

  const showStatusPopover = useCallback(
    (triggerEl: HTMLElement, label: string, variant: StatusPopoverVariant) => {
      const anchor = getAnchorCoords(triggerEl);
      setStatusPopover({ anchor, label, variant });

      if (popoverTimerRef.current) {
        window.clearTimeout(popoverTimerRef.current);
      }
      popoverTimerRef.current = window.setTimeout(() => {
        setStatusPopover(null);
        setCopiedId(null);
      }, 1600);
    },
    []
  );

  const generateOne = useCallback(
    async (activeConfig: PasswordConfig, triggerEl?: HTMLElement) => {
      const next = await generatePassword(activeConfig, seenPasswordsRef.current);
      setCurrentPassword(next);
      setHistory((prev) => [next, ...prev].slice(0, 50));
      setCopiedId(null);
      if (triggerEl) {
        showStatusPopover(triggerEl, 'New password generated', 'generate');
      }
    },
    [showStatusPopover]
  );

  const generateMany = useCallback(
    async (triggerEl?: HTMLElement) => {
      const batch = await generatePasswordBatch(config, batchSize, seenPasswordsRef.current);
      if (batch.length > 0) {
        setCurrentPassword(batch[0]);
        setHistory((prev) => [...batch, ...prev].slice(0, 50));
        setCopiedId(null);
        if (triggerEl) {
          showStatusPopover(
            triggerEl,
            `${batch.length} unique passwords generated`,
            'generate'
          );
        }
      }
    },
    [config, batchSize, showStatusPopover]
  );

  useEffect(() => {
    let cancelled = false;
    generatePassword(config, seenPasswordsRef.current).then((next) => {
      if (!cancelled) {
        setCurrentPassword(next);
        setHistory((prev) => [next, ...prev].slice(0, 50));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [config]);

  useEffect(() => {
    return () => {
      if (popoverTimerRef.current) {
        window.clearTimeout(popoverTimerRef.current);
      }
    };
  }, []);

  const copyText = useCallback(
    async (item: GeneratedPassword, triggerEl: HTMLElement) => {
      try {
        await navigator.clipboard.writeText(item.value);
      } catch {
        const textarea = document.createElement('textarea');
        textarea.value = item.value;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      setCopiedId(item.id);
      showStatusPopover(triggerEl, 'Copied to clipboard', 'copy');
    },
    [showStatusPopover]
  );

  const deleteHistoryItem = useCallback((item: GeneratedPassword) => {
    seenPasswordsRef.current.delete(item.value);
    setHistory((prev) => prev.filter((entry) => entry.id !== item.id));
  }, []);

  const clearHistory = useCallback(() => {
    seenPasswordsRef.current.clear();
    if (currentPassword) {
      seenPasswordsRef.current.add(currentPassword.value);
    }
    setHistory([]);
  }, [currentPassword]);

  const strengthReport = useMemo(
    () => (currentPassword ? analyzePasswordStrength(currentPassword) : null),
    [currentPassword]
  );

  return (
    <div className="desktop-stage">
      <div className="mac-window">
        <div className="window-body">
          <main className="main-grid">
            <div className="stack-col">
              <PasswordDisplay
                password={currentPassword}
                masked={masked}
                copied={Boolean(currentPassword && copiedId === currentPassword.id)}
                batchSize={batchSize}
                onToggleMask={() => setMasked((m) => !m)}
                onCopy={(el) => currentPassword && void copyText(currentPassword, el)}
                onRegenerate={(el) => void generateOne(config, el)}
                onGenerateBatch={(el) => void generateMany(el)}
              />

              <StrengthMeter report={strengthReport} />

              <SessionHistory
                items={history}
                copiedId={copiedId}
                masked={masked}
                onCopyItem={(item, el) => void copyText(item, el)}
                onSelectItem={(item) => setCurrentPassword(item)}
                onDeleteItem={deleteHistoryItem}
                onClearAll={clearHistory}
              />
            </div>

            <div className="stack-col">
              <ConfigPanel
                config={config}
                batchSize={batchSize}
                isStrongCompliant={strengthReport?.isStrongCompliant ?? true}
                onChange={setConfig}
                onBatchSizeChange={setBatchSize}
              />
            </div>
          </main>

          <footer className="app-footer">
            <span>© {new Date().getFullYear()} pacificooyanibiii</span>
          </footer>
        </div>
      </div>

      <StatusPopover popover={statusPopover} />
    </div>
  );
}

export default App;
