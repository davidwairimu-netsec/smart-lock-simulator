import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
const iconTone: Record<Tone, string> = {
  neutral: 'bg-slate-700/40 text-slate-300', accent: 'bg-sky-500/15 text-sky-300', success: 'bg-emerald-500/15 text-emerald-300',
  warning: 'bg-amber-500/15 text-amber-300', danger: 'bg-red-500/15 text-red-300',
};
export function StatCard({ label, value, icon, tone = 'neutral', hint }: { label: string; value: string | number; icon: ReactNode; tone?: Tone; hint?: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-850)]/70 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg', iconTone[tone])}>{icon}</span>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight text-slate-100">{value}</div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
