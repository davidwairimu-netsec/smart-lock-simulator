import { useMemo, useState } from 'react';
import { ScrollText, Search, Download, Filter } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { useUserStore } from '../store/useUserStore';
import { SEVERITY_LABEL, SEVERITY_RANK } from '../lib/severity';
import { formatDateTime } from '../lib/format';
import type { AuditEvent, AuthMethod, Severity } from '../types';

const METHODS: (AuthMethod | 'System' | 'All')[] = ['All', 'PIN', 'RFID', 'Biometric', 'System'];
const SEVERITIES: (Severity | 'All')[] = ['All', 'info', 'low', 'medium', 'high', 'critical'];

function csvEscape(v: string) { return `"${v.replace(/"/g, '""')}"`; }

export function ActivityLogs() {
  const events = useUserStore((s) => s.auditEvents);
  const users = useUserStore((s) => s.users);

  const [query, setQuery] = useState('');
  const [method, setMethod] = useState<typeof METHODS[number]>('All');
  const [severity, setSeverity] = useState<typeof SEVERITIES[number]>('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [userFilter, setUserFilter] = useState<string>('All');

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (query.trim()) {
        const q = query.toLowerCase();
        if (![e.identityLabel, e.category, e.reason ?? '', e.userId ?? '', e.method].some((s) => s.toLowerCase().includes(q))) return false;
      }
      if (method !== 'All' && e.method !== method) return false;
      if (severity !== 'All' && e.severity !== severity) return false;
      if (userFilter !== 'All' && e.userId !== userFilter) return false;
      if (fromDate && e.timestamp.slice(0, 10) < fromDate) return false;
      if (toDate && e.timestamp.slice(0, 10) > toDate) return false;
      return true;
    });
  }, [events, query, method, severity, fromDate, toDate, userFilter]);

  const exportCsv = () => {
    const headers = ['Timestamp', 'Event ID', 'Identity', 'User ID', 'Method', 'Category', 'Outcome', 'Severity', 'Reason', 'Door State', 'Acknowledged'];
    const rows = filtered.map((e: AuditEvent) => [
      e.timestamp, e.id, e.identityLabel, e.userId ?? '', e.method, e.category, e.outcome, e.severity, e.reason ?? '', e.doorStateAfter, e.acknowledged ? 'yes' : 'no',
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => csvEscape(String(c))).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Immutable event stream from the authentication and door engines."
        icon={<ScrollText size={18} />}
        actions={<Button size="sm" variant="secondary" onClick={exportCsv} disabled={filtered.length === 0}><Download size={14} /> Export CSV</Button>}
      />

      <Card>
        <div className="space-y-3 border-b border-[var(--color-border-soft)] px-5 py-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search identity, event, reason…"
                className="h-9 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 pl-8 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <select value={method} onChange={(e) => setMethod(e.target.value as typeof method)}
                className="h-9 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-2 text-xs text-slate-200">
                {METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <select value={severity} onChange={(e) => setSeverity(e.target.value as typeof severity)}
                className="h-9 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-2 text-xs text-slate-200">
                {SEVERITIES.map((s) => <option key={s} value={s}>{s === 'All' ? 'All severities' : SEVERITY_LABEL[s]}</option>)}
              </select>
              <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)}
                className="h-9 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-2 text-xs text-slate-200">
                <option value="All">All users</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <Filter size={12} />
            <label>From <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
              className="ml-1 rounded border border-[var(--color-border-soft)] bg-slate-900 px-2 py-0.5 text-xs text-slate-200" /></label>
            <label>To <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
              className="ml-1 rounded border border-[var(--color-border-soft)] bg-slate-900 px-2 py-0.5 text-xs text-slate-200" /></label>
            <button onClick={() => { setQuery(''); setMethod('All'); setSeverity('All'); setFromDate(''); setToDate(''); setUserFilter('All'); }}
              className="ml-auto text-sky-300 hover:text-sky-200">Reset</button>
            <span>{filtered.length} / {events.length}</span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<ScrollText size={22} />} title="No events match" description="Adjust filters or trigger authentication events." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border-soft)] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Timestamp</th>
                  <th className="px-5 py-3 font-medium">Identity</th>
                  <th className="px-5 py-3 font-medium">Method</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Severity</th>
                  <th className="px-5 py-3 font-medium">Result</th>
                  <th className="px-5 py-3 font-medium">Door</th>
                  <th className="px-5 py-3 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-soft)]">
                {filtered.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-800/30">
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-400">{formatDateTime(e.timestamp)}</td>
                    <td className="px-5 py-3 text-slate-200">{e.identityLabel}</td>
                    <td className="px-5 py-3"><Badge tone="accent">{e.method}</Badge></td>
                    <td className="px-5 py-3 text-xs text-slate-400">{e.category}</td>
                    <td className="px-5 py-3">
                      <Badge tone={
                        e.severity === 'critical' ? 'danger'
                        : e.severity === 'high' ? 'danger'
                        : e.severity === 'medium' ? 'warning'
                        : 'neutral'
                      }>{SEVERITY_LABEL[e.severity]}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={e.outcome === 'granted' || e.outcome === 'unlocked' ? 'success' : 'danger'}>{e.outcome}</Badge>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400">{e.doorStateAfter}</td>
                    <td className="px-5 py-3 text-xs text-slate-400">{e.reason ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <div className="px-5 py-3 text-xs text-slate-500">
          <strong className="text-slate-300">Note:</strong> this audit log is stored in browser <code className="mx-1 rounded bg-slate-800 px-1">localStorage</code> for the simulator. In production it must be written to an append-only store (WORM storage, immutable DB, or signed log chain) to satisfy audit integrity requirements.
        </div>
      </Card>
    </div>
  );
}