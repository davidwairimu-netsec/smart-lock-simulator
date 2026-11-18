import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AuthSettings, DoorSettings, NotificationSettings, SettingsSnapshot,
} from '../types';

interface SettingsState {
  door: DoorSettings;
  auth: AuthSettings;
  notifications: NotificationSettings;

  updateDoor: (p: Partial<DoorSettings>) => void;
  updateAuth: (p: Partial<AuthSettings>) => void;
  updateNotifications: (p: Partial<NotificationSettings>) => void;

  resetAll: () => void;
  exportSnapshot: () => SettingsSnapshot;
  exportAllData: () => string;
  importAllData: (json: string) => { ok: boolean; error?: string };
  restoreDemo: () => void;
}

export const DEFAULT_DOOR: DoorSettings = {
  autoRelockEnabled: true,
  autoRelockSeconds: 15,
  defaultState: 'LOCKED',
  lockdownBehavior: 'block_all',
  tamperSimulationEnabled: true,
};

export const DEFAULT_AUTH: AuthSettings = {
  maxFailedAttempts: 3,
  lockoutSeconds: 30,
  pinLength: 6,
  enabledMethods: { pin: true, rfid: true, biometric: true },
  guestDefaultExpiryDays: 7,
};

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  onFailedAuth: true,
  onRepeatedFailures: true,
  onUnauthorizedCard: true,
  onTamper: true,
  onLockdown: true,
};

const VERSION = '0.7.0';
const STORAGE_KEYS = ['smartlock-door', 'smartlock-users', 'smartlock-auth', 'smartlock-settings'];

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      door: DEFAULT_DOOR,
      auth: DEFAULT_AUTH,
      notifications: DEFAULT_NOTIFICATIONS,

      updateDoor: (p) => set((s) => ({ door: { ...s.door, ...p } })),
      updateAuth: (p) => set((s) => ({ auth: { ...s.auth, ...p } })),
      updateNotifications: (p) => set((s) => ({ notifications: { ...s.notifications, ...p } })),

      resetAll: () => {
        set({ door: DEFAULT_DOOR, auth: DEFAULT_AUTH, notifications: DEFAULT_NOTIFICATIONS });
        // Dynamic imports to break cycle
        import('./useDoorStore').then((m) => {
          m.useDoorStore.getState().setConfig({ autoRelockSeconds: DEFAULT_DOOR.autoRelockSeconds });
        });
        import('./useUserStore').then((m) => {
          m.useUserStore.getState().setConfig({
            maxFailedAttempts: DEFAULT_AUTH.maxFailedAttempts,
            lockoutSeconds: DEFAULT_AUTH.lockoutSeconds,
            pinLength: DEFAULT_AUTH.pinLength,
          });
        });
      },

      exportSnapshot: () => ({
        door: get().door,
        auth: get().auth,
        notifications: get().notifications,
        exportedAt: new Date().toISOString(),
        version: VERSION,
      }),

      exportAllData: () => {
        const blob: Record<string, unknown> = {
          version: VERSION,
          exportedAt: new Date().toISOString(),
          settings: get().exportSnapshot(),
        };
        for (const key of STORAGE_KEYS) {
          try {
            const raw = localStorage.getItem(key);
            if (raw) blob[key] = JSON.parse(raw);
          } catch {}
        }
        return JSON.stringify(blob, null, 2);
      },

      importAllData: (json) => {
        try {
          const data = JSON.parse(json);
          if (!data || typeof data !== 'object') return { ok: false, error: 'Invalid file.' };
          for (const key of STORAGE_KEYS) {
            if (data[key]) localStorage.setItem(key, JSON.stringify(data[key]));
          }
          window.location.reload();
          return { ok: true };
        } catch (e: any) {
          return { ok: false, error: e.message ?? 'Parse error.' };
        }
      },

      restoreDemo: () => {
        for (const key of STORAGE_KEYS) localStorage.removeItem(key);
        window.location.reload();
      },
    }),
    { name: 'smartlock-settings' },
  ),
);

export const APP_VERSION = VERSION;
