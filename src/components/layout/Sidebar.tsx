import { NavLink } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import { NAV_ITEMS } from './navItems';
import { cn } from '../../lib/cn';
export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      <div className={cn('fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')} onClick={onClose} aria-hidden="true" />
      <aside className={cn('fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[var(--color-border-soft)] bg-[var(--color-surface-900)] transition-transform lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex h-16 items-center justify-between border-b border-[var(--color-border-soft)] px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-inset ring-sky-400/30"><ShieldCheck size={20} /></span>
            <div><p className="text-sm font-bold tracking-widest text-slate-100">SMARTLOCK</p><p className="text-[10px] uppercase tracking-wider text-slate-500">Access Control</p></div>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden" aria-label="Close navigation"><X size={18} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink to={item.path} end={item.path === '/'} onClick={onClose} className={({ isActive }) => cn('group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', isActive ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-400/20' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200')}>
                    <Icon size={18} className="shrink-0" /><span className="truncate">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-t border-[var(--color-border-soft)] p-4">
          <div className="rounded-lg bg-slate-800/50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Simulation Environment</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Demo simulator only. Not connected to real hardware.</p>
          </div>
        </div>
      </aside>
    </>
  );
}
