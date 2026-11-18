import { CheckCircle2, XCircle } from 'lucide-react';
import type { AccessEvent } from '../../types';
import { formatDateTime } from '../../lib/format';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
export function RecentActivity({ events }: { events: AccessEvent[] }) {
  if (events.length === 0) return <EmptyState icon={<XCircle size={22} />} title="No recent activity" description="Access attempts will appear here once the simulator records events." />;
  return (
    <ul className="divide-y divide-[var(--color-border-soft)]">
      {events.map((e) => (
        <li key={e.id} className="flex items-center gap-3 px-5 py-3">
          <span className={e.result === 'granted' ? 'text-emerald-400' : 'text-red-400'}>{e.result === 'granted' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{e.identityLabel}</p><p className="text-xs text-slate-500">{e.method} · {formatDateTime(e.timestamp)}</p></div>
          <Badge tone={e.result === 'granted' ? 'success' : 'danger'}>{e.result === 'granted' ? 'Granted' : 'Denied'}</Badge>
        </li>
      ))}
    </ul>
  );
}
