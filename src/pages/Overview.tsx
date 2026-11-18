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
