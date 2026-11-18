import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuditEvent, DoorConfig, DoorLifecycleState, DoorLogEvent, EventCategory } from '../types';
import { severityFor } from '../lib/severity';
import { useUserStore } from './useUserStore';
import { useSettingsStore } from './useSettingsStore';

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

function emit(category: EventCategory, actor: string, reason?: string, outcome: AuditEvent['outcome'] = 'locked') {
  const state = useDoorStore.getState().status;
  useUserStore.getState().addAuditEvent({
    timestamp: new Date().toISOString(),
    userId: null,
    identityLabel: actor,
    method: 'System',
    category,
    outcome,
    reason,
    doorStateAfter: state,
    severity: severityFor(category),
  });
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
        const settings = useSettingsStore.getState().door ?? { autoRelockEnabled: true, autoRelockSeconds: 15, defaultState: 'LOCKED', lockdownBehavior: 'block_all', tamperSimulationEnabled: true };

        if (s.status === 'EMERGENCY_LOCKDOWN') {
          if (settings.lockdownBehavior === 'block_all') {
            return { ok: false, message: 'System is in emergency lockdown.' };
          }
          if (!actor.toLowerCase().includes('admin')) {
            return { ok: false, message: 'Lockdown: only administrators may unlock.' };
          }
        }
        if (s.status === 'JAMMED') return { ok: false, message: 'Door is jammed. Clear jam first.' };
        if (s.status === 'UNLOCKED') return { ok: false, message: 'Door is already unlocked.' };
        if (s.status === 'UNLOCKING' || s.status === 'LOCKING') return { ok: false, message: 'Door is transitioning. Please wait.' };

        set({ status: 'UNLOCKING', lastChangedBy: actor });
        setTimeout(() => {
          if (get().status !== 'UNLOCKING') return;
          const expiry = settings.autoRelockEnabled
            ? Date.now() + settings.autoRelockSeconds * 1000
            : null;
          set({
            status: 'UNLOCKED',
            lastUnlockedAt: new Date().toISOString(),
            unlockExpiresAt: expiry,
          });
          const evt: DoorLogEvent = { id: uid(), timestamp: new Date().toISOString(), action: 'unlock', actor, reason };
          set((st) => ({ events: [evt, ...st.events].slice(0, 200) }));
          emit('door_unlocked', actor, reason, 'unlocked');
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
          const evt: DoorLogEvent = { id: uid(), timestamp: new Date().toISOString(), action: 'lock', actor };
          set((st) => ({ events: [evt, ...st.events].slice(0, 200) }));
          emit('door_locked', actor, undefined, 'locked');
        }, get().config.transitionMs);

        return { ok: true, message: 'Locking…' };
      },

      forceRelock: (actor) => {
        if (get().status === 'EMERGENCY_LOCKDOWN') return;
        set({ status: 'LOCKING', lastChangedBy: actor, unlockExpiresAt: null });
        setTimeout(() => {
          if (get().status !== 'LOCKING') return;
          set({ status: 'LOCKED', lastLockedAt: new Date().toISOString() });
          const evt: DoorLogEvent = { id: uid(), timestamp: new Date().toISOString(), action: 'auto-relock', actor, reason: 'Automatic relock' };
          set((st) => ({ events: [evt, ...st.events].slice(0, 200) }));
          emit('door_auto_locked', actor, 'Automatic relock', 'locked');
        }, get().config.transitionMs);
      },

      triggerJam: (actor) => {
        const settings = useSettingsStore.getState().door ?? { autoRelockEnabled: true, autoRelockSeconds: 15, defaultState: 'LOCKED', lockdownBehavior: 'block_all', tamperSimulationEnabled: true };
        if (!settings.tamperSimulationEnabled) return;
        if (get().status === 'EMERGENCY_LOCKDOWN') return;
        set({ status: 'JAMMED', lastChangedBy: actor, unlockExpiresAt: null });
        const evt: DoorLogEvent = { id: uid(), timestamp: new Date().toISOString(), action: 'jam', actor, reason: 'Simulated obstruction' };
        set((st) => ({ events: [evt, ...st.events].slice(0, 200) }));
        emit('tamper_alert', actor, 'Simulated physical jam', 'jammed');
      },

      clearJam: (actor) => {
        if (get().status !== 'JAMMED') return;
        set({ status: 'LOCKED', lastLockedAt: new Date().toISOString(), lastChangedBy: actor });
        emit('door_locked', actor, 'Jam cleared', 'locked');
      },

      enterLockdown: (actor) => {
        set({ status: 'EMERGENCY_LOCKDOWN', lastChangedBy: actor, unlockExpiresAt: null });
        emit('lockdown_engaged', actor, 'Emergency lockdown engaged', 'lockdown');
      },

      exitLockdown: (actor) => {
        if (get().status !== 'EMERGENCY_LOCKDOWN') return;
        set({ status: 'LOCKED', lastLockedAt: new Date().toISOString(), lastChangedBy: actor });
        emit('lockdown_released', actor, 'Lockdown released', 'locked');
      },

      setConfig: (partial) => set((s) => ({ config: { ...s.config, ...partial } })),

      _heartbeat: () => {
        const s = get();
        if (s.status === 'UNLOCKED' && s.unlockExpiresAt !== null && Date.now() >= s.unlockExpiresAt) {
          s.forceRelock('system');
        }
        set({ tick: s.tick + 1 });
      },

      reset: () => set({
        status: 'LOCKED',
        lastLockedAt: null,
        lastUnlockedAt: null,
        lastChangedBy: null,
        unlockExpiresAt: null,
        events: [],
      }),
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
