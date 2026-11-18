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
