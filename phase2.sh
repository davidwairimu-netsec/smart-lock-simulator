#!/usr/bin/env bash
set -euo pipefail
echo "Writing Phase 2 files..."

mkdir -p src/store src/components/door

# ---------- src/store/useDoorHeartbeat.ts ----------
cat > src/store/useDoorHeartbeat.ts << 'EOF'
import { useEffect } from 'react';
import { useDoorStore } from './useDoorStore';

export function useDoorHeartbeat() {
  const heartbeat = useDoorStore((s) => s._heartbeat);
  useEffect(() => {
    const t = setInterval(heartbeat, 1000);
    return () => clearInterval(t);
  }, [heartbeat]);
}
EOF

# ---------- src/store/useDoorStore.ts ----------
cat > src/store/useDoorStore.ts << 'EOF'
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DoorConfig, DoorLifecycleState, DoorLogEvent } from '../types';

interface DoorState {
  status: DoorLifecycleState;
  lastLockedAt: string | null;
  lastUnlockedAt: string | null;
  lastChangedBy: string | null;
  unlockExpiresAt: number | null;
  config: DoorConfig;
  events: DoorLogEvent[];
  tick: number;
  requestUnlock: (actor: string, reason?: string) => { ok: boolean; message: string };
  requestLock: (actor: string) => { ok: boolean; message: string };
  forceRelock: (actor: string) => void;
  triggerJam: (actor: string) => void;
  clearJam: (actor: string) => void;
  enterLockdown: (actor: string) => void;
  exitLockdown: (actor: string) => void;
  setConfig: (partial: Partial<DoorConfig>) => void;
  _heartbeat: () => void;
  reset: () => void;
}

const DEFAULT_CONFIG: DoorConfig = { autoRelockSeconds: 15, transitionMs: 1200, jamProbability: 0 };
const uid = () => Math.random().toString(36).slice(2, 10);

function pushEvent(
  set: (p: Partial<DoorState> | ((s: DoorState) => Partial<DoorState>)) => void,
  action: DoorLogEvent['action'],
  actor: string,
  reason?: string,
) {
  const evt: DoorLogEvent = { id: uid(), timestamp: new Date().toISOString(), action, actor, reason };
  set((s) => ({ events: [evt, ...s.events].slice(0, 200) }));
}

export const useDoorStore = create<DoorState>()(
  persist(
    (set, get) => ({
      status: 'LOCKED',
      lastLockedAt: null,
      lastUnlockedAt: null,
      lastChangedBy: null,
      unlockExpiresAt: null,
      config: DEFAULT_CONFIG,
      events: [],
      tick: 0,

      requestUnlock: (actor, reason) => {
        const s = get();
        if (s.status === 'EMERGENCY_LOCKDOWN') return { ok: false, message: 'System is in emergency lockdown.' };
        if (s.status === 'JAMMED') return { ok: false, message: 'Door is jammed. Clear jam first.' };
        if (s.status === 'UNLOCKED') return { ok: false, message: 'Door is already unlocked.' };
        if (s.status === 'UNLOCKING' || s.status === 'LOCKING') return { ok: false, message: 'Door is transitioning. Please wait.' };

        set({ status: 'UNLOCKING', lastChangedBy: actor });
        setTimeout(() => {
          if (get().status !== 'UNLOCKING') return;
          const expiry = Date.now() + get().config.autoRelockSeconds * 1000;
          set({ status: 'UNLOCKED', lastUnlockedAt: new Date().toISOString(), unlockExpiresAt: expiry });
          pushEvent(set, 'unlock', actor, reason);
        }, get().config.transitionMs);
        return { ok: true, message: 'Unlocking…' };
      },

      requestLock: (actor) => {
        const s = get();
        if (s.status === 'EMERGENCY_LOCKDOWN') return { ok: false, message: 'Already in emergency lockdown.' };
        if (s.status === 'JAMMED') return { ok: false, message: 'Door is jammed. Cannot lock.' };
        if (s.status === 'LOCKED') return { ok: false, message: 'Door is already locked.' };
        if (s.status === 'UNLOCKING' || s.status === 'LOCKING') return { ok: false, message: 'Door is transitioning. Please wait.' };

        set({ status: 'LOCKING', lastChangedBy: actor, unlockExpiresAt: null });
        setTimeout(() => {
          if (get().status !== 'LOCKING') return;
          set({ status: 'LOCKED', lastLockedAt: new Date().toISOString(), unlockExpiresAt: null });
          pushEvent(set, 'lock', actor);
        }, get().config.transitionMs);
        return { ok: true, message: 'Locking…' };
      },

      forceRelock: (actor) => {
        if (get().status === 'EMERGENCY_LOCKDOWN') return;
        set({ status: 'LOCKING', lastChangedBy: actor, unlockExpiresAt: null });
        setTimeout(() => {
          if (get().status !== 'LOCKING') return;
          set({ status: 'LOCKED', lastLockedAt: new Date().toISOString() });
          pushEvent(set, 'auto-relock', actor, 'Automatic relock');
        }, get().config.transitionMs);
      },

      triggerJam: (actor) => {
        if (get().status === 'EMERGENCY_LOCKDOWN') return;
        set({ status: 'JAMMED', lastChangedBy: actor, unlockExpiresAt: null });
        pushEvent(set, 'jam', actor, 'Simulated physical obstruction');
      },

      clearJam: (actor) => {
        if (get().status !== 'JAMMED') return;
        set({ status: 'LOCKED', lastLockedAt: new Date().toISOString(), lastChangedBy: actor });
        pushEvent(set, 'lock', actor, 'Jam cleared');
      },

      enterLockdown: (actor) => {
        set({ status: 'EMERGENCY_LOCKDOWN', lastChangedBy: actor, unlockExpiresAt: null });
        pushEvent(set, 'lockdown', actor, 'Emergency lockdown engaged');
      },

      exitLockdown: (actor) => {
        if (get().status !== 'EMERGENCY_LOCKDOWN') return;
        set({ status: 'LOCKED', lastLockedAt: new Date().toISOString(), lastChangedBy: actor });
        pushEvent(set, 'lockdown-release', actor, 'Lockdown released');
      },

      setConfig: (partial) => set((st) => ({ config: { ...st.config, ...partial } })),

      _heartbeat: () => {
        const s = get();
        if (s.status === 'UNLOCKED' && s.unlockExpiresAt !== null && Date.now() >= s.unlockExpiresAt) {
          s.forceRelock('system');
        }
        set({ tick: s.tick + 1 });
      },

      reset: () => set({ status: 'LOCKED', lastLockedAt: null, lastUnlockedAt: null, lastChangedBy: null, unlockExpiresAt: null, events: [] }),
    }),
    {
      name: 'smartlock-door',
      partialize: (s) => ({
        status: s.status === 'LOCKING' || s.status === 'UNLOCKING' ? 'LOCKED' : s.status,
        lastLockedAt: s.lastLockedAt,
        lastUnlockedAt: s.lastUnlockedAt,
        config: s.config,
        unlockExpiresAt: s.unlockExpiresAt,
      }),
    },
  ),
);
EOF

# ---------- src/components/door/DoorVisual.tsx ----------
cat > src/components/door/DoorVisual.tsx << 'EOF'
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
EOF

echo "✅ Phase 2 files written."
echo ""
echo "Tree:"
find src/store src/components/door -type f | sort
