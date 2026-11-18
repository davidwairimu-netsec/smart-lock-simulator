#!/usr/bin/env bash
set -euo pipefail
echo "Writing Phase 3 files..."

mkdir -p src/store src/lib src/components/auth

# ---------- src/types/index.ts (append) ----------
if ! grep -q "AuthOutcome" src/types/index.ts; then
  cat >> src/types/index.ts << 'EOF'

// ── Phase 3: authentication types ────────────────────────────
export type AuthOutcome =
  | 'granted'
  | 'denied'
  | 'invalid_credentials'
  | 'account_disabled'
  | 'card_revoked'
  | 'locked_out'
  | 'expired'
  | 'permission_denied'
  | 'unregistered';

export interface AuthResult {
  outcome: AuthOutcome;
  message: string;
  user?: User;
  method: AuthMethod;
  timestamp: string;
}

export interface AuthEvent {
  id: string;
  timestamp: string;
  userId: string | null;
  identityLabel: string;
  method: AuthMethod;
  outcome: AuthOutcome;
  reason?: string;
}

export interface AuthConfig {
  maxFailedAttempts: number;
  lockoutSeconds: number;
  pinLength: number;
}

export interface LockoutState {
  failedAttempts: number;
  lockedUntil: number | null;
}
EOF
fi

# ---------- src/store/useUserStore.ts ----------
cat > src/store/useUserStore.ts << 'EOF'
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthConfig, AuthEvent, User } from '../types';
import { DEMO_USERS } from '../data/mockData';

interface UserState {
  users: User[];
  events: AuthEvent[];
  config: AuthConfig;
  addEvent: (e: Omit<AuthEvent, 'id'>) => void;
  clearEvents: () => void;
  setConfig: (p: Partial<AuthConfig>) => void;
  findById: (id: string) => User | undefined;
  findByPin: (pin: string) => User | undefined;
  findByRfid: (rfid: string) => User | undefined;
  findByName: (name: string) => User | undefined;
  toggleStatus: (id: string) => void;
  togglePermission: (id: string, method: 'pin' | 'rfid' | 'biometric') => void;
  revokeCard: (id: string) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const DEFAULT_CONFIG: AuthConfig = { maxFailedAttempts: 3, lockoutSeconds: 30, pinLength: 6 };

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      users: DEMO_USERS.map((u) => ({ ...u })),
      events: [],
      config: DEFAULT_CONFIG,

      addEvent: (e) => {
        const evt: AuthEvent = { ...e, id: uid() };
        set((s) => ({ events: [evt, ...s.events].slice(0, 500) }));
      },
      clearEvents: () => set({ events: [] }),
      setConfig: (p) => set((s) => ({ config: { ...s.config, ...p } })),

      findById: (id) => get().users.find((u) => u.id === id),
      findByPin: (pin) => get().users.find((u) => u.pin === pin),
      findByRfid: (rfid) => get().users.find((u) => u.rfidCardId === rfid),
      findByName: (name) => get().users.find((u) => u.fullName === name),

      toggleStatus: (id) => set((s) => ({
        users: s.users.map((u) => u.id === id ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' } : u),
      })),

      togglePermission: (id, method) => set((s) => ({
        users: s.users.map((u) => u.id === id ? { ...u, permissions: { ...u.permissions, [method]: !u.permissions[method] } } : u),
      })),

      revokeCard: (id) => set((s) => ({
        users: s.users.map((u) => u.id === id ? { ...u, rfidCardId: '' } : u),
      })),
    }),
    { name: 'smartlock-users' },
  ),
);
EOF

# ---------- src/store/useAuthStore.ts ----------
cat > src/store/useAuthStore.ts << 'EOF'
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthResult, LockoutState } from '../types';

interface AuthState {
  pin: LockoutState;
  rfid: LockoutState;
  biometric: LockoutState;
  lastResult: AuthResult | null;
  recordFailure: (method: 'pin' | 'rfid' | 'biometric', max: number, lockoutSeconds: number) => void;
  resetFailures: (method: 'pin' | 'rfid' | 'biometric') => void;
  isLockedOut: (method: 'pin' | 'rfid' | 'biometric') => boolean;
  remainingLockout: (method: 'pin' | 'rfid' | 'biometric') => number;
  setLastResult: (r: AuthResult | null) => void;
}

const empty = (): LockoutState => ({ failedAttempts: 0, lockedUntil: null });

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      pin: empty(),
      rfid: empty(),
      biometric: empty(),
      lastResult: null,

      recordFailure: (method, max, lockoutSeconds) =>
        set((s) => {
          const cur = s[method];
          const fails = cur.failedAttempts + 1;
          const lockedUntil = fails >= max ? Date.now() + lockoutSeconds * 1000 : cur.lockedUntil;
          return { [method]: { failedAttempts: fails, lockedUntil } } as Partial<AuthState>;
        }),

      resetFailures: (method) => set({ [method]: empty() } as Partial<AuthState>),

      isLockedOut: (method) => {
        const cur = get()[method];
        return cur.lockedUntil !== null && Date.now() < cur.lockedUntil;
      },

      remainingLockout: (method) => {
        const cur = get()[method];
        if (cur.lockedUntil === null) return 0;
        return Math.max(0, Math.ceil((cur.lockedUntil - Date.now()) / 1000));
      },

      setLastResult: (r) => set({ lastResult: r }),
    }),
    { name: 'smartlock-auth' },
  ),
);
EOF

# ---------- src/lib/authEngine.ts ----------
cat > src/lib/authEngine.ts << 'EOF'
import type { AuthMethod, AuthResult, User } from '../types';
import { useUserStore } from '../store/useUserStore';
import { useAuthStore } from '../store/useAuthStore';
import { useDoorStore } from '../store/useDoorStore';

function baseResult(method: AuthMethod, outcome: AuthResult['outcome'], message: string, user?: User): AuthResult {
  return { method, outcome, message, user, timestamp: new Date().toISOString() };
}

function checkAccountAndPermissions(user: User, method: AuthMethod): AuthResult | null {
  if (user.status !== 'active') return baseResult(method, 'account_disabled', 'Account is disabled.', user);
  if (user.accessExpiresAt && new Date(user.accessExpiresAt).getTime() < Date.now()) return baseResult(method, 'expired', 'Access has expired.', user);
  const permKey = method === 'PIN' ? 'pin' : method === 'RFID' ? 'rfid' : 'biometric';
  if (!user.permissions[permKey]) return baseResult(method, 'permission_denied', `${method} access not permitted.`, user);
  return null;
}

function attemptUnlock(user: User): AuthResult | null {
  const door = useDoorStore.getState();
  const res = door.requestUnlock(user.fullName, `${user.role} authenticated`);
  if (!res.ok) return baseResult('PIN', 'denied', `Access denied: ${res.message}`, user);
  return null;
}

function finalize(result: AuthResult): AuthResult {
  useAuthStore.getState().setLastResult(result);
  useUserStore.getState().addEvent({
    timestamp: result.timestamp,
    userId: result.user?.id ?? null,
    identityLabel: result.user?.fullName ?? 'Unknown',
    method: result.method,
    outcome: result.outcome,
    reason: result.outcome === 'granted' ? undefined : result.message,
  });
  return result;
}

function fail(method: AuthMethod, outcome: AuthResult['outcome'], message: string, user?: User): AuthResult {
  const cfg = useUserStore.getState().config;
  const key = method === 'PIN' ? 'pin' : method === 'RFID' ? 'rfid' : 'biometric';
  useAuthStore.getState().recordFailure(key, cfg.maxFailedAttempts, cfg.lockoutSeconds);
  return finalize(baseResult(method, outcome, message, user));
}

function guardLockout(method: AuthMethod): AuthResult | null {
  const key = method === 'PIN' ? 'pin' : method === 'RFID' ? 'rfid' : 'biometric';
  if (useAuthStore.getState().isLockedOut(key)) {
    const secs = useAuthStore.getState().remainingLockout(key);
    return finalize(baseResult(method, 'locked_out', `Authentication locked. Try again in ${secs}s.`));
  }
  return null;
}

export function authenticatePin(pin: string): AuthResult {
  const lock = guardLockout('PIN'); if (lock) return lock;
  const cfg = useUserStore.getState().config;
  if (pin.length !== cfg.pinLength || !/^\d+$/.test(pin)) return fail('PIN', 'invalid_credentials', `PIN must be ${cfg.pinLength} digits.`);
  const user = useUserStore.getState().findByPin(pin);
  if (!user) return fail('PIN', 'invalid_credentials', 'Invalid PIN.');
  const block = checkAccountAndPermissions(user, 'PIN'); if (block) return fail('PIN', block.outcome, block.message, user);
  const unlockErr = attemptUnlock(user); if (unlockErr) return finalize(unlockErr);
  useAuthStore.getState().resetFailures('pin');
  return finalize(baseResult('PIN', 'granted', `Access granted to ${user.fullName}.`, user));
}

export function authenticateRfid(cardId: string): AuthResult {
  const lock = guardLockout('RFID'); if (lock) return lock;
  if (!cardId.trim()) return fail('RFID', 'invalid_credentials', 'No card presented.');
  const user = useUserStore.getState().findByRfid(cardId);
  if (!user) return fail('RFID', 'unregistered', 'Unregistered card.');
  const block = checkAccountAndPermissions(user, 'RFID');
  if (block) {
    if (user.rfidCardId === '' || !user.permissions.rfid) return fail('RFID', 'card_revoked', 'Card revoked or not permitted.', user);
    return fail('RFID', block.outcome, block.message, user);
  }
  const unlockErr = attemptUnlock(user); if (unlockErr) return finalize({ ...unlockErr, method: 'RFID' });
  useAuthStore.getState().resetFailures('rfid');
  return finalize(baseResult('RFID', 'granted', `Access granted to ${user.fullName}.`, user));
}

export function authenticateBiometric(fingerprintId: string): AuthResult {
  const lock = guardLockout('Biometric'); if (lock) return lock;
  const user = useUserStore.getState().findByName(fingerprintId);
  if (!user) return fail('Biometric', 'unregistered', 'Fingerprint not recognised.');
  const block = checkAccountAndPermissions(user, 'Biometric'); if (block) return fail('Biometric', block.outcome, block.message, user);
  const unlockErr = attemptUnlock(user); if (unlockErr) return finalize({ ...unlockErr, method: 'Biometric' });
  useAuthStore.getState().resetFailures('biometric');
  return finalize(baseResult('Biometric', 'granted', `Access granted to ${user.fullName}.`, user));
}
EOF

# ---------- src/components/auth/PinPad.tsx ----------
cat > src/components/auth/PinPad.tsx << 'EOF'
import { useState } from 'react';
import { Delete, X, Check } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';

export function PinPad({ onSubmit, maxLength, disabled }: { onSubmit: (pin: string) => void; maxLength: number; disabled?: boolean }) {
  const [pin, setPin] = useState('');
  const add = (d: string) => { if (disabled) return; if (pin.length >= maxLength) return; setPin((p) => p + d); };
  const del = () => setPin((p) => p.slice(0, -1));
  const clear = () => setPin('');
  const submit = () => { if (pin.length === 0) return; onSubmit(pin); setPin(''); };

  return (
    <div className="space-y-4">
      <div className="flex h-14 items-center justify-center rounded-lg border border-[var(--color-border-soft)] bg-slate-900 font-mono text-2xl tracking-[0.5em] text-slate-100">
        {pin.length === 0 ? <span className="text-sm tracking-normal text-slate-500">Enter PIN</span> : '•'.repeat(pin.length).padEnd(maxLength, ' ')}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => add(d)} disabled={disabled} className="h-12 rounded-lg bg-slate-800 text-lg font-medium text-slate-100 ring-1 ring-inset ring-slate-700 transition-colors hover:bg-slate-700 disabled:opacity-50">{d}</button>
        ))}
        <button onClick={clear} disabled={disabled} className="h-12 rounded-lg bg-slate-800 text-xs font-medium text-slate-300 ring-1 ring-inset ring-slate-700 hover:bg-slate-700 disabled:opacity-50">Clear</button>
        <button onClick={() => add('0')} disabled={disabled} className="h-12 rounded-lg bg-slate-800 text-lg font-medium text-slate-100 ring-1 ring-inset ring-slate-700 hover:bg-slate-700 disabled:opacity-50">0</button>
        <button onClick={del} disabled={disabled} className="flex h-12 items-center justify-center rounded-lg bg-slate-800 ring-1 ring-inset ring-slate-700 hover:bg-slate-700 disabled:opacity-50"><Delete size={18} className="text-slate-300" /></button>
      </div>
      <div className="flex gap-2">
        <button onClick={submit} disabled={disabled || pin.length === 0} className={cn('flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-600 h-11 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50')}><Check size={16} /> Authenticate</button>
        <Button variant="ghost" size="md" onClick={clear} disabled={disabled}><X size={16} /></Button>
      </div>
    </div>
  );
}
EOF

# ---------- src/components/auth/RfidReader.tsx ----------
cat > src/components/auth/RfidReader.tsx << 'EOF'
import { CreditCard, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/cn';

export interface DemoCard { id: string; label: string; hint: string; }

export function RfidReader({ cards, onScan, disabled }: { cards: DemoCard[]; onScan: (cardId: string) => void; disabled?: boolean }) {
  const [scanning, setScanning] = useState<string | null>(null);
  const scan = (cardId: string) => { if (disabled) return; setScanning(cardId); setTimeout(() => { onScan(cardId); setScanning(null); }, 900); };

  return (
    <div className="space-y-4">
      <div className="flex h-24 items-center justify-center rounded-lg border border-[var(--color-border-soft)] bg-slate-900">
        <div className="relative">
          <CreditCard size={40} className={cn('text-sky-400', scanning && 'animate-pulse')} />
          {scanning && <span className="absolute -inset-3 animate-pulse-ring rounded-full" />}
        </div>
      </div>
      <p className="text-center text-xs text-slate-500">Select a card to simulate a tap.</p>
      <ul className="space-y-2">
        {cards.map((c) => (
          <li key={c.id}>
            <button onClick={() => scan(c.id)} disabled={disabled || scanning !== null} className="w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 px-4 py-2.5 text-left transition-colors hover:bg-slate-800 disabled:opacity-50">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-slate-100">{c.label}</p><p className="text-xs text-slate-500">{c.hint}</p></div>
                {scanning === c.id && <Loader2 size={16} className="animate-spin text-sky-400" />}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
EOF

# ---------- src/components/auth/FingerprintScanner.tsx ----------
cat > src/components/auth/FingerprintScanner.tsx << 'EOF'
import { Fingerprint, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/cn';

export interface DemoFinger { id: string; label: string; hint: string; }

export function FingerprintScanner({ fingers, onScan, disabled }: { fingers: DemoFinger[]; onScan: (fingerId: string) => void; disabled?: boolean }) {
  const [scanning, setScanning] = useState<string | null>(null);
  const scan = (id: string) => { if (disabled) return; setScanning(id); setTimeout(() => { onScan(id); setScanning(null); }, 1200); };

  return (
    <div className="space-y-4">
      <div className="flex h-32 items-center justify-center rounded-lg border border-[var(--color-border-soft)] bg-slate-900">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-sky-500/30">
          <Fingerprint size={56} className={cn('text-sky-400 transition-colors', scanning && 'text-sky-300')} />
          {scanning && <span className="absolute inset-0 animate-pulse-ring rounded-full" />}
        </div>
      </div>
      <p className="text-center text-xs text-slate-500">Simulated biometric — not real fingerprint recognition.</p>
      <ul className="space-y-2">
        {fingers.map((f) => (
          <li key={f.id}>
            <button onClick={() => scan(f.id)} disabled={disabled || scanning !== null} className="w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 px-4 py-2.5 text-left transition-colors hover:bg-slate-800 disabled:opacity-50">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-slate-100">{f.label}</p><p className="text-xs text-slate-500">{f.hint}</p></div>
                {scanning === f.id && <Loader2 size={16} className="animate-spin text-sky-400" />}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
EOF

# ---------- src/components/auth/AuthFeedback.tsx ----------
cat > src/components/auth/AuthFeedback.tsx << 'EOF'
import { CheckCircle2, XCircle, Lock, ShieldAlert } from 'lucide-react';
import type { AuthResult } from '../../types';
import { cn } from '../../lib/cn';

const LABEL: Record<AuthResult['outcome'], string> = {
  granted: 'ACCESS GRANTED', denied: 'ACCESS DENIED', invalid_credentials: 'INVALID CREDENTIALS',
  account_disabled: 'ACCOUNT DISABLED', card_revoked: 'CARD REVOKED', locked_out: 'AUTHENTICATION LOCKED',
  expired: 'ACCESS EXPIRED', permission_denied: 'PERMISSION DENIED', unregistered: 'UNREGISTERED CREDENTIAL',
};

export function AuthFeedback({ result }: { result: AuthResult | null }) {
  if (!result) return null;
  const ok = result.outcome === 'granted';
  const Icon = ok ? CheckCircle2 : result.outcome === 'locked_out' ? Lock : result.outcome === 'card_revoked' ? ShieldAlert : XCircle;
  return (
    <div className={cn('flex items-start gap-3 rounded-lg border px-4 py-3', ok ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-red-500/30 bg-red-500/10 text-red-200')}>
      <Icon size={20} className="mt-0.5 shrink-0" />
      <div className="min-w-0"><p className="text-sm font-semibold tracking-wide">{LABEL[result.outcome]}</p><p className="mt-0.5 text-xs opacity-80">{result.message}</p></div>
    </div>
  );
}
EOF

# ---------- src/pages/Authentication.tsx ----------
cat > src/pages/Authentication.tsx << 'EOF'
import { useEffect, useMemo, useState } from 'react';
import { Fingerprint, KeyRound, CreditCard, Lock } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { PinPad } from '../components/auth/PinPad';
import { RfidReader, type DemoCard } from '../components/auth/RfidReader';
import { FingerprintScanner, type DemoFinger } from '../components/auth/FingerprintScanner';
import { AuthFeedback } from '../components/auth/AuthFeedback';
import { authenticatePin, authenticateRfid, authenticateBiometric } from '../lib/authEngine';
import { useUserStore } from '../store/useUserStore';
import { useAuthStore } from '../store/useAuthStore';
import { cn } from '../lib/cn';

type Tab = 'pin' | 'rfid' | 'biometric';

export function Authentication() {
  const [tab, setTab] = useState<Tab>('pin');
  const [result, setResult] = useState<ReturnType<typeof authenticatePin> | null>(null);
  const config = useUserStore((s) => s.config);
  const users = useUserStore((s) => s.users);
  const isLockedOut = useAuthStore((s) => s.isLockedOut);
  const remaining = useAuthStore((s) => s.remainingLockout);
  const tick = useTick();

  const cards: DemoCard[] = useMemo(() => {
    const known = users.filter((u) => u.rfidCardId).map((u) => ({ id: u.rfidCardId, label: u.fullName, hint: `Registered to ${u.role} · ${u.id}` }));
    return [...known, { id: 'RFID-UNKNOWN-999', label: 'Unknown Card', hint: 'Unregistered test card' }, { id: '', label: 'Revoked Card', hint: 'Card with no valid credential' }];
  }, [users]);

  const fingers: DemoFinger[] = useMemo(() => {
    const known = users.map((u) => ({ id: u.fullName, label: u.fullName, hint: u.permissions.biometric ? 'Registered fingerprint' : 'Biometric not permitted' }));
    return [...known, { id: 'Intruder', label: 'Unknown Finger', hint: 'Unregistered fingerprint' }];
  }, [users]);

  const onPin = (pin: string) => setResult(authenticatePin(pin));
  const onRfid = (id: string) => setResult(authenticateRfid(id));
  const onBio = (id: string) => setResult(authenticateBiometric(id));

  useEffect(() => { void tick; }, [tick]);

  const locked = isLockedOut(tab);

  return (
    <div className="space-y-6">
      <PageHeader title="Authentication" description="Central authentication engine. Every attempt is validated, logged, and — on success — sent to the door engine." icon={<Fingerprint size={18} />} actions={<Badge tone="accent" dot>Max {config.maxFailedAttempts} fails · {config.lockoutSeconds}s lockout</Badge>} />
      <AuthFeedback result={result} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { id: 'pin' as Tab, label: 'PIN', icon: KeyRound },
          { id: 'rfid' as Tab, label: 'RFID / NFC', icon: CreditCard },
          { id: 'biometric' as Tab, label: 'Biometric', icon: Fingerprint },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} className={cn('flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors', tab === t.id ? 'border-sky-500/40 bg-sky-500/10 text-sky-200' : 'border-[var(--color-border-soft)] bg-slate-800/40 text-slate-300 hover:bg-slate-800')}>
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>
      <Card>
        <CardHeader title={tab === 'pin' ? 'PIN Keypad' : tab === 'rfid' ? 'RFID Card Reader' : 'Fingerprint Scanner'} subtitle={tab === 'pin' ? `Enter ${config.pinLength}-digit PIN. Demo: 123456, 456789, 789012` : tab === 'rfid' ? 'Select a demonstration card to scan.' : 'Simulated biometric scanning. Not real recognition.'} icon={<Lock size={16} />} />
        <CardBody>
          {locked ? (
            <div className="flex items-center gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-200">
              <Lock size={18} />
              <div><p className="text-sm font-semibold">Authentication temporarily locked</p><p className="text-xs opacity-80">Try again in {remaining(tab)}s. Correct credentials are required to unlock.</p></div>
            </div>
          ) : tab === 'pin' ? (
            <PinPad onSubmit={onPin} maxLength={config.pinLength} />
          ) : tab === 'rfid' ? (
            <RfidReader cards={cards} onScan={onRfid} />
          ) : (
            <FingerprintScanner fingers={fingers} onScan={onBio} />
          )}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Demo Credentials" subtitle="For testing only — do not use in production" />
        <CardBody>
          <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-lg bg-slate-800/40 px-3 py-2"><p className="font-medium text-slate-200">Admin</p><p className="text-slate-500">PIN 123456 · RFID-ADM-001</p></div>
            <div className="rounded-lg bg-slate-800/40 px-3 py-2"><p className="font-medium text-slate-200">Staff</p><p className="text-slate-500">PIN 456789 · RFID-STF-001</p></div>
            <div className="rounded-lg bg-slate-800/40 px-3 py-2"><p className="font-medium text-slate-200">Guest</p><p className="text-slate-500">PIN 789012 · RFID-GST-001</p></div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function useTick() {
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(id); }, []);
  return t;
}
EOF

# ---------- src/pages/ActivityLogs.tsx ----------
cat > src/pages/ActivityLogs.tsx << 'EOF'
import { useMemo, useState } from 'react';
import { ScrollText, Search } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { useUserStore } from '../store/useUserStore';
import { formatDateTime } from '../lib/format';

export function ActivityLogs() {
  const events = useUserStore((s) => s.events);
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    if (!query.trim()) return events;
    const q = query.toLowerCase();
    return events.filter((e) => e.identityLabel.toLowerCase().includes(q) || e.method.toLowerCase().includes(q) || e.outcome.toLowerCase().includes(q));
  }, [events, query]);

  return (
    <div className="space-y-6">
      <PageHeader title="Activity Logs" description="Audit trail from the authentication engine." icon={<ScrollText size={18} />} actions={<div className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…" className="h-8 w-48 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 pl-8 pr-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none" /></div>} />
      <Card>
        {filtered.length === 0 ? (
          <EmptyState icon={<ScrollText size={22} />} title="No authentication events yet" description="Attempt an authentication on the Authentication page to populate this log." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border-soft)] text-xs uppercase tracking-wider text-slate-500">
                <tr><th className="px-5 py-3 font-medium">Timestamp</th><th className="px-5 py-3 font-medium">Identity</th><th className="px-5 py-3 font-medium">Method</th><th className="px-5 py-3 font-medium">Outcome</th><th className="px-5 py-3 font-medium">Reason</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-soft)]">
                {filtered.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-800/30">
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-400">{formatDateTime(e.timestamp)}</td>
                    <td className="px-5 py-3 text-slate-200">{e.identityLabel}</td>
                    <td className="px-5 py-3"><Badge tone="accent">{e.method}</Badge></td>
                    <td className="px-5 py-3"><Badge tone={e.outcome === 'granted' ? 'success' : e.outcome === 'locked_out' ? 'warning' : 'danger'}>{e.outcome}</Badge></td>
                    <td className="px-5 py-3 text-xs text-slate-400">{e.reason ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
EOF

# ---------- src/pages/SystemSettings.tsx ----------
cat > src/pages/SystemSettings.tsx << 'EOF'
import { useState } from 'react';
import { Settings } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useDoorStore } from '../store/useDoorStore';
import { useUserStore } from '../store/useUserStore';

export function SystemSettings() {
  const doorConfig = useDoorStore((s) => s.config);
  const setDoorConfig = useDoorStore((s) => s.setConfig);
  const authConfig = useUserStore((s) => s.config);
  const setAuthConfig = useUserStore((s) => s.setConfig);
  const [relock, setRelock] = useState(doorConfig.autoRelockSeconds);
  const [maxFails, setMaxFails] = useState(authConfig.maxFailedAttempts);
  const [lockout, setLockout] = useState(authConfig.lockoutSeconds);
  const [pinLen, setPinLen] = useState(authConfig.pinLength);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setDoorConfig({ autoRelockSeconds: Math.min(600, Math.max(3, Math.floor(relock))) });
    setAuthConfig({ maxFailedAttempts: Math.min(10, Math.max(1, Math.floor(maxFails))), lockoutSeconds: Math.min(600, Math.max(5, Math.floor(lockout))), pinLength: Math.min(8, Math.max(4, Math.floor(pinLen))) });
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Configure simulator parameters. These persist to localStorage." icon={<Settings size={18} />} />
      <Card>
        <CardHeader title="Door Configuration" subtitle="Applies to the running simulator" />
        <CardBody className="space-y-4">
          <label className="block"><span className="text-sm font-medium text-slate-300">Auto-relock window (seconds)</span><p className="mt-0.5 text-xs text-slate-500">Between 3 and 600.</p><input type="number" min={3} max={600} value={relock} onChange={(e) => setRelock(Number(e.target.value))} className="mt-2 w-32 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Authentication Configuration" subtitle="Enforced by the authentication engine" />
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block"><span className="text-sm font-medium text-slate-300">Max failed attempts</span><input type="number" min={1} max={10} value={maxFails} onChange={(e) => setMaxFails(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
            <label className="block"><span className="text-sm font-medium text-slate-300">Lockout duration (s)</span><input type="number" min={5} max={600} value={lockout} onChange={(e) => setLockout(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
            <label className="block"><span className="text-sm font-medium text-slate-300">PIN length</span><input type="number" min={4} max={8} value={pinLen} onChange={(e) => setPinLen(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
          </div>
          <div className="flex items-center gap-2"><Button size="sm" onClick={save}>Save all settings</Button>{saved && <span className="text-xs text-emerald-400">Saved.</span>}</div>
        </CardBody>
      </Card>
    </div>
  );
}
EOF

echo "✅ All Phase 3 files written."
echo ""
find src/store src/lib src/components/auth -type f | sort
