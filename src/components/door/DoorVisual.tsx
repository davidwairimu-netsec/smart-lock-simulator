import { Lock, Unlock, ShieldAlert, AlertTriangle, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DoorLifecycleState } from '../../types';
import { cn } from '../../lib/cn';

export const STATE_META: Record<
  DoorLifecycleState,
  { label: string; tone: string; icon: ReactNode; doorColor: string }
> = {
  LOCKED: { label: 'Locked', tone: 'text-emerald-300', icon: <Lock size={18} />, doorColor: 'from-slate-700 to-slate-800' },
  UNLOCKED: { label: 'Unlocked', tone: 'text-amber-300', icon: <Unlock size={18} />, doorColor: 'from-sky-800 to-slate-800' },
  LOCKING: { label: 'Locking…', tone: 'text-sky-300', icon: <Loader2 size={18} className="animate-spin" />, doorColor: 'from-slate-700 to-slate-800' },
  UNLOCKING: { label: 'Unlocking…', tone: 'text-sky-300', icon: <Loader2 size={18} className="animate-spin" />, doorColor: 'from-sky-800 to-slate-800' },
  JAMMED: { label: 'Jammed', tone: 'text-red-300', icon: <AlertTriangle size={18} />, doorColor: 'from-red-900 to-slate-800' },
  EMERGENCY_LOCKDOWN: { label: 'Emergency Lockdown', tone: 'text-red-300', icon: <ShieldAlert size={18} />, doorColor: 'from-red-950 to-slate-900' },
};

export function DoorVisual({ status }: { status: DoorLifecycleState }) {
  const meta = STATE_META[status];
  const isOpen = status === 'UNLOCKED' || status === 'UNLOCKING';

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-80 w-56 items-center justify-center [perspective:1000px]">
        <div className="absolute inset-0 rounded-t-2xl rounded-b-md border-4 border-slate-700 bg-slate-900 shadow-inner" />
        <div
          className={cn('absolute inset-2 origin-left rounded-t-xl rounded-b-sm bg-gradient-to-br shadow-2xl transition-transform duration-700', meta.doorColor)}
          style={{ transform: isOpen ? 'rotateY(-72deg)' : 'rotateY(0deg)', transformStyle: 'preserve-3d' }}
        >
          <div className="absolute inset-3 rounded-md border border-white/5" />
          <div className="absolute inset-x-3 top-3 h-1/3 rounded-md border border-white/5" />
          <div className="absolute inset-x-3 bottom-3 h-1/3 rounded-md border border-white/5" />
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="flex h-10 w-4 items-center justify-center rounded-sm bg-slate-950/80 ring-1 ring-white/10">
              <div className="h-3 w-1.5 rounded-sm bg-slate-400" />
            </div>
          </div>
          <div className="absolute right-5 top-1/2 h-1.5 w-10 -translate-y-1/2 rounded-full bg-slate-300/80 shadow" />
        </div>
        <div
          className={cn(
            'absolute -inset-1 rounded-t-2xl rounded-b-md opacity-40 blur-xl transition-colors',
            status === 'EMERGENCY_LOCKDOWN' && 'bg-red-600',
            status === 'JAMMED' && 'bg-red-500',
            status === 'UNLOCKED' && 'bg-amber-400',
            status === 'LOCKED' && 'bg-emerald-500',
            (status === 'LOCKING' || status === 'UNLOCKING') && 'bg-sky-500',
          )}
        />
      </div>
      <div className={cn('mt-4 flex items-center gap-2 text-sm font-medium', meta.tone)}>
        {meta.icon}<span>{meta.label}</span>
      </div>
    </div>
  );
}
