import type { ReactNode } from 'react';
export function PageHeader({ title, description, actions, icon }: { title: string; description?: string; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {icon && <span className="mt-1 flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300">{icon}</span>}
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">{title}</h1>{description && <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>}</div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
