import type { ReactNode } from 'react';
export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/60 text-slate-400">{icon}</div>
      <div><p className="text-sm font-medium text-slate-200">{title}</p>{description && <p className="mt-1 max-w-sm text-xs text-slate-400">{description}</p>}</div>
      {action}
    </div>
  );
}
