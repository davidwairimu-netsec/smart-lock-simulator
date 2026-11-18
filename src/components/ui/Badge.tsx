import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
const toneClasses: Record<Tone, string> = {
  neutral: 'bg-slate-700/40 text-slate-300 ring-slate-500/30',
  accent: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
  success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
  warning: 'bg-amber-500/15 text-amber-300 ring-amber-400/30',
  danger: 'bg-red-500/15 text-red-300 ring-red-400/30',
};
export function Badge({ children, tone = 'neutral', className, dot = false }: { children: ReactNode; tone?: Tone; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', toneClasses[tone], className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', tone === 'success' && 'bg-emerald-400', tone === 'warning' && 'bg-amber-400', tone === 'danger' && 'bg-red-400', tone === 'accent' && 'bg-sky-400', tone === 'neutral' && 'bg-slate-400')} />}
      {children}
    </span>
  );
}
