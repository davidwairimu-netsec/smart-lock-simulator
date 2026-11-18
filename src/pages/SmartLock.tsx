import { useMemo, useState } from 'react';
import { DoorClosed, Lock, Unlock, Clock, ShieldAlert, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DoorVisual, STATE_META } from '../components/door/DoorVisual';
import { useDoorStore } from '../store/useDoorStore';
import { formatDateTime } from '../lib/format';
import { cn } from '../lib/cn';

export function SmartLock() {
  const status = useDoorStore((s) => s.status);
  const lastLockedAt = useDoorStore((s) => s.lastLockedAt);
  const lastUnlockedAt = useDoorStore((s) => s.lastUnlockedAt);
  const unlockExpiresAt = useDoorStore((s) => s.unlockExpiresAt);
  const tick = useDoorStore((s) => s.tick);
  const config = useDoorStore((s) => s.config);
  const events = useDoorStore((s) => s.events);
  const requestUnlock = useDoorStore((s) => s.requestUnlock);
  const requestLock = useDoorStore((s) => s.requestLock);
  const forceRelock = useDoorStore((s) => s.forceRelock);
  const triggerJam = useDoorStore((s) => s.triggerJam);
  const clearJam = useDoorStore((s) => s.clearJam);
  const enterLockdown = useDoorStore((s) => s.enterLockdown);
  const exitLockdown = useDoorStore((s) => s.exitLockdown);

  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const remaining = useMemo(() => {
    if (status !== 'UNLOCKED' || unlockExpiresAt === null) return null;
    return Math.max(0, Math.ceil((unlockExpiresAt - Date.now()) / 1000));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, unlockExpiresAt, tick]);

  const meta = STATE_META[status];
  const busy = status === 'LOCKING' || status === 'UNLOCKING';
  const notify = (r: { ok: boolean; message: string }) =>
    setMessage({ tone: r.ok ? 'ok' : 'err', text: r.message });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Lock"
        description="Interactive door state engine. Unlock requests from elsewhere in the app respect this state."
        icon={<DoorClosed size={18} />}
        actions={<Badge tone={status === 'LOCKED' ? 'success' : status === 'UNLOCKED' ? 'warning' : status === 'JAMMED' || status === 'EMERGENCY_LOCKDOWN' ? 'danger' : 'accent'} dot>{meta.label}</Badge>}
      />

      {message && (
        <div className={cn('flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm',
          message.tone === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-red-500/30 bg-red-500/10 text-red-200')}>
          {message.tone === 'ok' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Door" subtitle="Animated state preview" icon={<Lock size={16} />} />
          <CardBody><DoorVisual status={status} /></CardBody>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title="Controls & Timing" subtitle="Manual and simulated controls" icon={<Unlock size={16} />} />
          <CardBody className="space-y-5">
            {remaining !== null && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-amber-300">Auto-relock in</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums text-amber-200">{remaining}s</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Button variant="primary" onClick={() => notify(requestUnlock('Admin', 'Manual unlock'))}
                disabled={busy || status === 'EMERGENCY_LOCKDOWN' || status === 'JAMMED' || status === 'UNLOCKED'}>
                <Unlock size={16} /> Unlock
              </Button>
              <Button variant="secondary" onClick={() => notify(requestLock('Admin'))}
                disabled={busy || status === 'LOCKED' || status === 'EMERGENCY_LOCKDOWN' || status === 'JAMMED'}>
                <Lock size={16} /> Lock
              </Button>
              <Button variant="ghost" onClick={() => { forceRelock('Admin'); setMessage({ tone: 'ok', text: 'Forced relock initiated.' }); }}
                disabled={status !== 'UNLOCKED'}>
                <Clock size={16} /> Force relock
              </Button>
              <Button variant="ghost"
                onClick={() => {
                  if (status === 'JAMMED') { clearJam('Admin'); setMessage({ tone: 'ok', text: 'Jam cleared.' }); }
                  else { triggerJam('Admin'); setMessage({ tone: 'err', text: 'Simulated physical jam triggered.' }); }
                }}
                disabled={status === 'EMERGENCY_LOCKDOWN'}>
                <AlertTriangle size={16} /> {status === 'JAMMED' ? 'Clear jam' : 'Simulate jam'}
              </Button>
            </div>

            <div className="rounded-lg bg-slate-800/40 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm text-slate-300"><Clock size={16} className="text-sky-400" /><span>Last locked: <span className="text-slate-400">{formatDateTime(lastLockedAt)}</span></span></div>
              <div className="flex items-center gap-2 text-sm text-slate-300"><Clock size={16} className="text-amber-400" /><span>Last unlocked: <span className="text-slate-400">{formatDateTime(lastUnlockedAt)}</span></span></div>
              <div className="flex items-center gap-2 text-sm text-slate-300"><ShieldAlert size={16} className="text-slate-400" /><span>Auto-relock window: <span className="text-slate-400">{config.autoRelockSeconds}s</span></span></div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/5 p-3">
              <div>
                <p className="text-sm font-medium text-red-200">Emergency Lockdown</p>
                <p className="text-xs text-red-300/70">Blocks all normal unlock requests.</p>
              </div>
              <Button variant={status === 'EMERGENCY_LOCKDOWN' ? 'secondary' : 'danger'} size="sm"
                onClick={() => {
                  if (status === 'EMERGENCY_LOCKDOWN') { exitLockdown('Admin'); setMessage({ tone: 'ok', text: 'Lockdown released.' }); }
                  else { enterLockdown('Admin'); setMessage({ tone: 'err', text: 'Emergency lockdown engaged.' }); }
                }}>
                {status === 'EMERGENCY_LOCKDOWN' ? 'Release' : 'Engage'}
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Door Event Log" subtitle="Last 10 door transitions" />
        <CardBody className="p-0">
          {events.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-400">No door events yet. Use the controls above.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border-soft)]">
              {events.slice(0, 10).map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                  <Badge tone={e.action === 'lock' || e.action === 'auto-relock' ? 'success' : e.action === 'unlock' ? 'warning' : e.action === 'jam' || e.action === 'lockdown' ? 'danger' : 'accent'}>{e.action}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-200">by <span className="font-medium">{e.actor}</span></p>
                    {e.reason && <p className="text-xs text-slate-500">{e.reason}</p>}
                  </div>
                  <span className="text-xs text-slate-500">{formatDateTime(e.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
