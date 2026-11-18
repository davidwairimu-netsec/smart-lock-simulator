#!/usr/bin/env bash
set -euo pipefail
echo "Writing remaining Phase 2 files..."

# ---------- src/pages/SmartLock.tsx ----------
cat > src/pages/SmartLock.tsx << 'EOF'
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
EOF

# ---------- src/components/layout/AppLayout.tsx ----------
cat > src/components/layout/AppLayout.tsx << 'EOF'
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useDoorHeartbeat } from '../../store/useDoorHeartbeat';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  useDoorHeartbeat();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[var(--color-surface-950)]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setSidebarOpen(true)} />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div key={location.pathname} className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
EOF

# ---------- src/pages/Overview.tsx ----------
cat > src/pages/Overview.tsx << 'EOF'
import { DoorClosed, DoorOpen, Users, CheckCircle2, XCircle, AlertTriangle, Lock, Unlock } from 'lucide-react';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge } from '../components/ui/Badge';
import { ActivityChart } from '../components/dashboard/ActivityChart';
import { MethodChart } from '../components/dashboard/MethodChart';
import { RecentActivity } from '../components/dashboard/RecentActivity';
import { DEMO_ACTIVITY, DEMO_ALERTS, DEMO_EVENTS, DEMO_METHOD_STATS, DEMO_USERS } from '../data/mockData';
import { formatDateTime } from '../lib/format';
import { useDoorStore } from '../store/useDoorStore';

export function Overview() {
  const activeUsers = DEMO_USERS.filter((u) => u.status === 'active').length;
  const successful = DEMO_EVENTS.filter((e) => e.result === 'granted').length;
  const failed = DEMO_EVENTS.filter((e) => e.result === 'denied').length;

  const doorStatus = useDoorStore((s) => s.status);
  const doorLocked = doorStatus === 'LOCKED';

  return (
    <div className="space-y-6">
      <PageHeader title="Security Overview" description="Live snapshot of your smart lock environment. Placeholder data shown until the access engine is connected." icon={<Lock size={18} />} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Door Status" value={doorLocked ? 'Locked' : 'Unlocked'} icon={doorLocked ? <DoorClosed size={18} /> : <DoorOpen size={18} />} tone={doorLocked ? 'success' : 'warning'} hint="Main entrance" />
        <StatCard label="Registered Users" value={DEMO_USERS.length} icon={<Users size={18} />} tone="accent" hint={`${activeUsers} active`} />
        <StatCard label="Successful Access" value={successful} icon={<CheckCircle2 size={18} />} tone="success" hint="Total granted" />
        <StatCard label="Failed Attempts" value={failed} icon={<XCircle size={18} />} tone="danger" hint="Total denied" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Access Activity" subtitle="Granted vs denied over time (demo)" icon={<Unlock size={16} />} />
          <CardBody className="p-0"><ActivityChart data={DEMO_ACTIVITY} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Authentication Methods" subtitle="Usage distribution" icon={<Lock size={16} />} />
          <CardBody className="p-0"><MethodChart data={DEMO_METHOD_STATS} /></CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent Access Activity" subtitle="Latest simulated events" />
          <CardBody className="p-0"><RecentActivity events={DEMO_EVENTS.slice(0, 6)} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Active Security Alerts" subtitle="Requires attention" icon={<AlertTriangle size={16} />} />
          <CardBody className="space-y-3">
            {DEMO_ALERTS.map((a) => (
              <div key={a.id} className="rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 p-3">
                <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-slate-200">{a.title}</p><Badge tone={a.severity === 'critical' ? 'danger' : a.severity === 'warning' ? 'warning' : 'neutral'}>{a.severity}</Badge></div>
                <p className="mt-1 text-xs text-slate-400">{a.description}</p>
                <p className="mt-1.5 text-[11px] text-slate-500">{formatDateTime(a.timestamp)}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
EOF

# ---------- src/components/layout/Topbar.tsx ----------
cat > src/components/layout/Topbar.tsx << 'EOF'
import { Menu, Bell, Wifi } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../ui/Badge';
import { formatTime } from '../../lib/format';
import { useDoorStore } from '../../store/useDoorStore';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const doorStatus = useDoorStore((s) => s.status);
  const doorTone = doorStatus === 'LOCKED' ? 'success'
    : doorStatus === 'UNLOCKED' ? 'warning'
    : doorStatus === 'JAMMED' || doorStatus === 'EMERGENCY_LOCKDOWN' ? 'danger'
    : 'accent';
  const doorLabel = doorStatus === 'LOCKED' ? 'Locked'
    : doorStatus === 'UNLOCKED' ? 'Unlocked'
    : doorStatus === 'JAMMED' ? 'Jammed'
    : doorStatus === 'EMERGENCY_LOCKDOWN' ? 'Lockdown'
    : doorStatus === 'LOCKING' ? 'Locking'
    : 'Unlocking';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--color-border-soft)] bg-[var(--color-surface-900)]/85 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
        <div className="hidden items-center gap-2 sm:flex"><span className="text-sm font-bold tracking-widest text-slate-100">SMARTLOCK</span><Badge tone="accent" dot>Simulator</Badge></div>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-1.5 text-xs text-slate-400 md:flex"><Wifi size={14} className="text-emerald-400" /><span>Online</span></div>
        <div className="flex items-center gap-1.5 text-xs"><Badge tone={doorTone} dot>{doorLabel}</Badge></div>
        <div className="hidden border-l border-[var(--color-border-soft)] pl-4 text-xs tabular-nums text-slate-300 sm:block">{now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: '2-digit' })} · {formatTime(now.toISOString())}</div>
        <button className="relative rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200" aria-label="Notifications"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400" /></button>
        <div className="flex items-center gap-2 border-l border-[var(--color-border-soft)] pl-2 sm:pl-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/15 text-xs font-semibold text-sky-300 ring-1 ring-inset ring-sky-400/30">SA</span>
          <div className="hidden leading-tight sm:block"><p className="text-xs font-semibold text-slate-200">System Admin</p><p className="text-[10px] text-slate-500">Administrator</p></div>
        </div>
      </div>
    </header>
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

export function SystemSettings() {
  const config = useDoorStore((s) => s.config);
  const setConfig = useDoorStore((s) => s.setConfig);
  const [seconds, setSeconds] = useState(config.autoRelockSeconds);
  const [saved, setSaved] = useState(false);

  const save = () => {
    const v = Math.min(600, Math.max(3, Math.floor(seconds)));
    setConfig({ autoRelockSeconds: v });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Configure simulator parameters. These persist to localStorage." icon={<Settings size={18} />} />
      <Card>
        <CardHeader title="Door Configuration" subtitle="Applies to the running simulator" />
        <CardBody className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-300" htmlFor="relock">Auto-relock window (seconds)</label>
            <p className="mt-0.5 text-xs text-slate-500">Between 3 and 600. Applies immediately after saving.</p>
            <div className="mt-2 flex items-center gap-2">
              <input id="relock" type="number" min={3} max={600} value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}
                className="w-32 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500" />
              <Button size="sm" onClick={save}>Save</Button>
              {saved && <span className="text-xs text-emerald-400">Saved.</span>}
            </div>
          </div>
          <dl className="divide-y divide-[var(--color-border-soft)]">
            <div className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-400">Transition duration</dt>
              <dd className="text-sm font-medium text-slate-200">{config.transitionMs} ms</dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-sm text-slate-400">PIN Length (Phase 3)</dt>
              <dd className="text-sm font-medium text-slate-200">6 digits</dd>
            </div>
          </dl>
        </CardBody>
      </Card>
    </div>
  );
}
EOF

# ---------- src/types/index.ts (append Phase 2 types) ----------
# Only append if DoorLifecycleState isn't already there.
if ! grep -q "DoorLifecycleState" src/types/index.ts; then
  cat >> src/types/index.ts << 'EOF'

// ── Phase 2: door simulation types ───────────────────────────
export type DoorLifecycleState =
  | 'LOCKED'
  | 'UNLOCKED'
  | 'LOCKING'
  | 'UNLOCKING'
  | 'JAMMED'
  | 'EMERGENCY_LOCKDOWN';

export interface DoorConfig {
  autoRelockSeconds: number;
  transitionMs: number;
  jamProbability: number;
}

export interface DoorLogEvent {
  id: string;
  timestamp: string;
  action: 'lock' | 'unlock' | 'auto-relock' | 'jam' | 'lockdown' | 'lockdown-release';
  actor: string;
  reason?: string;
}
EOF
fi

echo "✅ Remaining Phase 2 files written."
echo ""
echo "Line counts:"
wc -l src/pages/SmartLock.tsx src/components/layout/AppLayout.tsx src/pages/Overview.tsx src/components/layout/Topbar.tsx src/pages/SystemSettings.tsx src/types/index.ts src/store/useDoorHeartbeat.ts src/components/door/DoorVisual.tsx
