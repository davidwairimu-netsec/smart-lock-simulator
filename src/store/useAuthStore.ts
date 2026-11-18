import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthResult, LockoutState } from '../types';

interface AuthState {
  pin: LockoutState;
  rfid: LockoutState;
  biometric: LockoutState;
  lastResult: AuthResult | null;
  recordFailure: (method: 'pin' | 'rfid' | 'biometric', max: number, lockoutSeconds: number) => void;
  resetFailures: (method: 'pin' | 'rfid' | 'biometric') => void;
  isLockedOut: (method: 'pin' | 'rfid' | 'biometric') => boolean;
  remainingLockout: (method: 'pin' | 'rfid' | 'biometric') => number;
  setLastResult: (r: AuthResult | null) => void;
}

const empty = (): LockoutState => ({ failedAttempts: 0, lockedUntil: null });

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      pin: empty(),
      rfid: empty(),
      biometric: empty(),
      lastResult: null,

      recordFailure: (method, max, lockoutSeconds) =>
        set((s) => {
          const cur = s[method];
          const fails = cur.failedAttempts + 1;
          const lockedUntil = fails >= max ? Date.now() + lockoutSeconds * 1000 : cur.lockedUntil;
          return { [method]: { failedAttempts: fails, lockedUntil } } as Partial<AuthState>;
        }),

      resetFailures: (method) => set({ [method]: empty() } as Partial<AuthState>),

      isLockedOut: (method) => {
        const cur = get()[method];
        return cur.lockedUntil !== null && Date.now() < cur.lockedUntil;
      },

      remainingLockout: (method) => {
        const cur = get()[method];
        if (cur.lockedUntil === null) return 0;
        return Math.max(0, Math.ceil((cur.lockedUntil - Date.now()) / 1000));
      },

      setLastResult: (r) => set({ lastResult: r }),
    }),
    { name: 'smartlock-auth' },
  ),
);
