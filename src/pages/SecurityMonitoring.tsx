import { Activity, CheckCircle2, XCircle, AlertTriangle, DoorClosed, DoorOpen, Users, BellRing } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { StatCard } from '../components/ui/StatCard';
import { EmptyState } from '../components/ui/EmptyState';
import { useUserStore } from '../store/useUserStore';
import { useDoorStore } from '../store/useDoorStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { authSplit, methodUsage, hourlyActivity, dailyActivity, failuresByUser, activeAlerts } from '../lib/analytics';
import { SEVERITY_LABEL } from '../lib/severity';
import { formatDateTime } from '../lib/format';

const COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f87171', '#a78bfa'];

export function SecurityMonitoring() {
  const events = useUserStore((s) => s.auditEvents);
  const users = useUserStore((s) => s.users);
  const acknowledge = useUserStore((s) => s.acknowledgeAudit);
  const acknowledgeAll = useUserStore((s) => s.acknowledgeAll);
  const doorStatus = useDoorStore((s) => s.status);
  const notifications = useSettingsStore((s) => s.notifications);

  // Use plain variables instead of useMemo to avoid the useCallback crash
  const split = authSplit(events);
  const methodData = methodUsage(events);
  const hourly = hourlyActivity(events);
  const daily = dailyActivity(events);
  const failures = failuresByUser(events);
  
  const rawAlerts = activeAlerts(events, 'high');
  const alerts = rawAlerts.filter((a) => {
    if (a.category === 'invalid_pin' && !notifications.onFailedAuth) return false;
    if (a.category === 'lockout' && !notifications.onRepeatedFailures) return false;
    if (a.category === 'unauthorized_rfid' && !notifications.onUnauthorizedCard) return false;
    if (a.category === 'tamper_alert' && !notifications.onTamper) return false;
    if (a.category === 'lockdown_engaged' && !notifications.onLockdown) return false;
    return true;
  });

  const activeUsers = users.filter((u) => u.status === 'active').length;
  const totalAttempts = split.granted + split.failed;
  const doorLocked = doorStatus === 'LOCKED';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Monitoring"
        description="Live security analytics derived from the audit log."
        icon={<Activity size={18} />}
        actions={<Badge tone="accent" dot>{events.length} events</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Door Status" value={doorLocked ? 'Locked' : doorStatus} icon={doorLocked ? <DoorClosed size={18} /> : <DoorOpen size={18} />} tone={doorLocked ? 'success' : 'warning'} />
        <StatCard label="Authentication Attempts" value={totalAttempts} icon={<Users size={18} />} tone="accent" hint={`${activeUsers} active users`} />
        <StatCard label="Granted" value={split.granted} icon={<CheckCircle2 size={18} />} tone="success" />
        <StatCard label="Failed" value={split.failed} icon={<XCircle size={18} />} tone="danger" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Access Attempts (24h)" subtitle="Granted vs denied by 2-hour window" icon={<Activity size={16} />} />
          <CardBody className="p-0">
            <div className="h-64 w-full px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourly} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mon-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.35} /><stop offset="100%" stopColor="#34d399" stopOpacity={0} /></linearGradient>
                    <linearGradient id="mon-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f87171" stopOpacity={0.35} /><stop offset="100%" stopColor="#f87171" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a44" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e2a44', borderRadius: 8, fontSize: 12, color: '#e2e8f0' }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                  <Area type="monotone" dataKey="granted" name="Granted" stroke="#34d399" fill="url(#mon-g)" strokeWidth={2} />
                  <Area type="monotone" dataKey="denied" name="Denied" stroke="#f87171" fill="url(#mon-r)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Method Distribution" subtitle="PIN / RFID / Biometric" />
          <CardBody className="p-0">
            <div className="h-64 w-full px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={methodData} dataKey="count" nameKey="method" innerRadius={48} outerRadius={78} paddingAngle={3} stroke="none">
                    {methodData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e2a44', borderRadius: 8, fontSize: 12, color: '#e2e8f0' }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Daily Activity" subtitle="Last 7 days" />
          <CardBody className="p-0">
            <div className="h-56 w-full px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={daily}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a44" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e2a44', borderRadius: 8, fontSize: 12, color: '#e2e8f0' }} />
                  <Area type="monotone" dataKey="granted" name="Granted" stroke="#34d399" fill="#34d399" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="denied" name="Denied" stroke="#f87171" fill="#f87171" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Failed Attempts by Identity" subtitle="Top offenders" />
          <CardBody className="p-0">
            <div className="h-56 w-full px-2 py-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={failures} layout="vertical" margin={{ left: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2a44" />
                  <XAxis type="number" stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="user" stroke="#64748b" fontSize={10} tickLine={false} width={90} />
                  <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e2a44', borderRadius: 8, fontSize: 12, color: '#e2e8f0' }} />
                  <Bar dataKey="count" fill="#f87171" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Active Alerts"
          subtitle="High and critical events requiring attention"
          icon={<AlertTriangle size={16} />}
          action={alerts.length > 0 && (
            <button onClick={acknowledgeAll} className="text-xs font-medium text-sky-300 hover:text-sky-200">
              <BellRing size={12} className="mr-1 inline" /> Acknowledge all
            </button>
          )}
        />
        <CardBody className="p-0">
          {alerts.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={22} />} title="No active alerts" description="Failures and critical events will show here." />
          ) : (
            <ul className="divide-y divide-[var(--color-border-soft)]">
              {alerts.slice(0, 20).map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <Badge tone={a.severity === 'critical' ? 'danger' : 'warning'}>{SEVERITY_LABEL[a.severity]}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-200">{a.identityLabel} — {a.reason ?? a.category}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(a.timestamp)} · {a.method}</p>
                  </div>
                  <button onClick={() => acknowledge(a.id)} className="text-xs text-slate-400 hover:text-slate-200">Ack</button>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
