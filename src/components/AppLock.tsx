import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Delete, Lock } from 'lucide-react';

/*
 * Ilovaga kirish PIN qulfi (ixtiyoriy, Profil → «Kirishda PIN kod»).
 * PIN faqat shu telefonda saqlanadi (xesh), server va api.ts ga tegmaydi.
 * Qulf ochilgach 30 daqiqa qayta so'ralmaydi.
 */

const KEY = 'lal-v4-applock';
const UNLOCK_KEY = 'lal-v4-applock-unlocked-at';
const UNLOCK_MS = 30 * 60 * 1000;
export const APPLOCK_EVENT = 'lal-v4-applock-change';

type LockState = { enabled: boolean; hash: string } | null;

const safeGet = (k: string, store: Storage = localStorage): string | null => {
  try {
    return store.getItem(k);
  } catch {
    return null;
  }
};
const safeSet = (k: string, v: string | null, store: Storage = localStorage) => {
  try {
    if (v === null) store.removeItem(k);
    else store.setItem(k, v);
  } catch {
    /* private mode — qulf shunchaki ishlamaydi */
  }
};

const hashPin = (pin: string) => {
  let h = 5381;
  const s = `lal-anaar:${pin}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

export const readAppLock = (): LockState => {
  const raw = safeGet(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LockState;
  } catch {
    return null;
  }
};

export const setAppLock = (pin: string | null) => {
  if (pin) {
    safeSet(KEY, JSON.stringify({ enabled: true, hash: hashPin(pin) }));
    safeSet(UNLOCK_KEY, String(Date.now()), sessionStorage);
  } else {
    safeSet(KEY, null);
  }
  window.dispatchEvent(new Event(APPLOCK_EVENT));
};

const vibrate = (kind: 'light' | 'error' | 'success') => {
  const hf = (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: {
    impactOccurred: (s: string) => void; notificationOccurred: (s: string) => void;
  } } } }).Telegram?.WebApp?.HapticFeedback;
  if (!hf) return;
  if (kind === 'light') hf.impactOccurred('light');
  else hf.notificationOccurred(kind);
};

/* ---------- Shared bank-style keypad ---------- */
export const PinPad: React.FC<{
  title: string;
  subtitle?: string;
  value: string;
  error?: boolean;
  disabled?: boolean;
  onKey: (k: string) => void;
  footer?: React.ReactNode;
  dark?: boolean;
}> = ({ title, subtitle, value, error, disabled, onKey, footer, dark }) => {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
  const ink = dark ? 'text-white' : 'text-[var(--text-primary)]';
  return (
    <div className="flex flex-col items-center">
      <span
        className={`w-14 h-14 rounded-full flex items-center justify-center ${
          dark ? 'bg-white/12 text-white' : 'bg-[var(--anor-soft)] text-[var(--anor-text)]'
        }`}
      >
        <Lock className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
      </span>
      <h2 className={`mt-4 text-[20px] font-bold text-center ${ink}`}>{title}</h2>
      {subtitle && (
        <p className={`mt-1 text-[13px] text-center ${dark ? 'text-white/70' : 'text-[var(--text-secondary)]'}`}>
          {subtitle}
        </p>
      )}

      <motion.div
        key={error ? `err-${value.length}` : 'ok'}
        animate={error ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.4 }}
        className="flex justify-center gap-5 my-8"
        aria-live="polite"
        aria-label={`${value.length} / 4`}
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-4 h-4 rounded-full transition-[background-color,transform] duration-150 ${
              error
                ? 'bg-[var(--error)] scale-110'
                : i < value.length
                  ? `${dark ? 'bg-white' : 'bg-[var(--anor)]'} scale-110`
                  : dark
                    ? 'bg-white/25'
                    : 'bg-[var(--border-strong)]'
            }`}
          />
        ))}
      </motion.div>

      <div className="grid grid-cols-3 gap-x-6 gap-y-4">
        {keys.map((k, idx) =>
          k === '' ? (
            <span key={idx} />
          ) : (
            <button
              key={k}
              type="button"
              disabled={disabled}
              aria-label={k === 'del' ? "O'chirish" : k}
              onClick={() => {
                vibrate('light');
                onKey(k);
              }}
              className={`w-[72px] h-[72px] rounded-full flex items-center justify-center transition-transform duration-100 active:scale-90 disabled:opacity-40 ${
                k === 'del'
                  ? ink
                  : dark
                    ? 'bg-white/10 text-white'
                    : 'bg-[var(--bg-raised)] border border-[var(--border-hairline)] text-[var(--text-primary)]'
              }`}
            >
              {k === 'del' ? (
                <Delete className="w-6 h-6" strokeWidth={1.75} />
              ) : (
                <span className="num-tall text-[32px]">{k}</span>
              )}
            </button>
          ),
        )}
      </div>
      {footer}
    </div>
  );
};

/* ---------- Lock screen on app open ---------- */
export const AppLockGate: React.FC = () => {
  const [lock, setLock] = useState<LockState>(() => readAppLock());
  const [locked, setLocked] = useState<boolean>(() => {
    const l = readAppLock();
    if (!l?.enabled) return false;
    const at = Number(safeGet(UNLOCK_KEY, sessionStorage) || 0);
    return !(at && Date.now() - at < UNLOCK_MS);
  });
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    const onChange = () => setLock(readAppLock());
    window.addEventListener(APPLOCK_EVENT, onChange);
    return () => window.removeEventListener(APPLOCK_EVENT, onChange);
  }, []);

  const onKey = useCallback(
    (k: string) => {
      setError(false);
      if (k === 'del') return setPin((p) => p.slice(0, -1));
      setPin((p) => {
        const next = (p + k).slice(0, 4);
        if (next.length === 4) {
          if (lock && hashPin(next) === lock.hash) {
            vibrate('success');
            safeSet(UNLOCK_KEY, String(Date.now()), sessionStorage);
            window.setTimeout(() => setLocked(false), 120);
          } else {
            vibrate('error');
            setError(true);
            window.setTimeout(() => setPin(''), 420);
          }
        }
        return next;
      });
    },
    [lock],
  );

  if (!locked || !lock?.enabled) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-[var(--anor)] flex flex-col items-center justify-center px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <PinPad
        dark
        title="PIN kodni kiriting"
        subtitle="Ilova himoyalangan"
        value={pin}
        error={error}
        onKey={onKey}
        footer={
          <button
            type="button"
            onClick={() => {
              setAppLock(null);
              setLocked(false);
            }}
            className="mt-8 text-[14px] font-semibold text-white/80 underline underline-offset-4"
          >
            PIN kodni unutdim
          </button>
        }
      />
    </div>
  );
};

/* ---------- Set-up flow used from Profile ---------- */
export const AppLockSetup: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [first, setFirst] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const onKey = (k: string) => {
    setError(false);
    if (k === 'del') return setPin((p) => p.slice(0, -1));
    const next = (pin + k).slice(0, 4);
    setPin(next);
    if (next.length < 4) return;
    if (!first) {
      window.setTimeout(() => {
        setFirst(next);
        setPin('');
      }, 150);
    } else if (next === first) {
      vibrate('success');
      setAppLock(next);
      window.setTimeout(onDone, 150);
    } else {
      vibrate('error');
      setError(true);
      window.setTimeout(() => {
        setFirst(null);
        setPin('');
      }, 450);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/45 flex items-end justify-center"
      onClick={onDone}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[var(--bg-card)] rounded-t-[24px] px-6 pt-6 pb-[max(24px,env(safe-area-inset-bottom))]"
      >
        <PinPad
          title={first ? 'PIN kodni takrorlang' : 'Yangi PIN kod'}
          subtitle={error ? 'Mos kelmadi — qaytadan kiriting' : 'Ilovani ochishda so’raladi'}
          value={pin}
          error={error}
          onKey={onKey}
        />
      </div>
    </div>
  );
};
