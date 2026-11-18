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
