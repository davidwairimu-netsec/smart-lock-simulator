import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
interface CardProps { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article'; }
export function Card({ children, className, as = 'div' }: CardProps) {
  const Tag = as;
  return <Tag className={cn('rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-850)]/70 shadow-sm', className)}>{children}</Tag>;
}
export function CardHeader({ title, subtitle, action, icon }: { title: string; subtitle?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border-soft)] px-5 py-4">
      <div className="flex items-start gap-3">
        {icon && <span className="mt-0.5 text-[var(--color-accent-400)]">{icon}</span>}
        <div><h3 className="text-sm font-semibold tracking-wide text-slate-100">{title}</h3>{subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}</div>
      </div>
      {action}
    </div>
  );
}
export function CardBody({ children, className }: { children: ReactNode; className?: string }) { return <div className={cn('px-5 py-4', className)}>{children}</div>; }
