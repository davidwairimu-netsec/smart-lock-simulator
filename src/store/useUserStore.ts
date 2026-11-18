import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  AuditEvent, AuthConfig, AuthEvent, AuthOutcome, RbacAction, User, UserRole,
} from '../types';
import { DEMO_USERS } from '../data/mockData';
import { assertCan, can } from '../lib/rbac';
import { categoryFromOutcome, severityFor } from '../lib/severity';
import { useDoorStore } from './useDoorStore';

interface UserState {
  users: User[];
  events: AuthEvent[];         // Phase 3 compat
  auditEvents: AuditEvent[];   // Phase 5 primary
  config: AuthConfig;
  actorRole: UserRole;

  addEvent: (e: Omit<AuthEvent, 'id'>) => void;
  addAuditEvent: (e: Omit<AuditEvent, 'id'>) => void;
  acknowledgeAudit: (id: string) => void;
  acknowledgeAll: () => void;
  clearEvents: () => void;
  setConfig: (p: Partial<AuthConfig>) => void;

  findById: (id: string) => User | undefined;
  findByPin: (pin: string) => User | undefined;
  findByRfid: (rfid: string) => User | undefined;
  findByName: (name: string) => User | undefined;
  findByEmail: (email: string) => User | undefined;

  can: (action: RbacAction) => boolean;
  setActorRole: (role: UserRole) => void;

  createUser: (data: Omit<User, 'id' | 'registeredAt'>) => User;
  updateUser: (id: string, patch: Partial<User>) => void;
  deleteUser: (id: string) => void;
  toggleStatus: (id: string) => void;
  togglePermission: (id: string, method: 'pin' | 'rfid' | 'biometric') => void;
  resetPin: (id: string, pin: string) => void;
  resetRfid: (id: string, cardId: string) => void;
  revokeCard: (id: string) => void;
  revokeBiometric: (id: string) => void;
  pruneExpiredGuests: () => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const DEFAULT_CONFIG: AuthConfig = { maxFailedAttempts: 3, lockoutSeconds: 30, pinLength: 6 };

function nextUserId(role: UserRole, users: User[]): string {
  const prefix = role === 'Administrator' ? 'ADM' : role === 'Staff' ? 'STF' : 'GST';
  const n = users.filter((u) => u.id.startsWith(prefix)).length + 1;
  return `${prefix}${String(n).padStart(3, '0')}`;
}

function backfill(u: Partial<User> & Pick<User, 'id' | 'fullName' | 'role' | 'registeredAt'>): User {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email ?? `${u.id.toLowerCase()}@smartlock.local`,
    role: u.role,
    pin: u.pin ?? '',
    rfidCardId: u.rfidCardId ?? '',
    biometricId: u.biometricId ?? u.id,
    permissions: u.permissions ?? { pin: true, rfid: true, biometric: true },
    status: u.status ?? 'active',
    registeredAt: u.registeredAt,
    accessExpiresAt: u.accessExpiresAt,
  };
}

function toAudit(e: AuthEvent): AuditEvent {
  const doorState = useDoorStore.getState().status;
  const category = categoryFromOutcome(e.outcome);
  return {
    id: e.id,
    timestamp: e.timestamp,
    userId: e.userId,
    identityLabel: e.identityLabel,
    method: e.method,
    category,
    outcome: e.outcome,
    reason: e.reason,
    doorStateAfter: doorState,
    severity: severityFor(category),
  };
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      users: DEMO_USERS.map((u) => backfill(u as any)),
      events: [],
      auditEvents: [],
      config: DEFAULT_CONFIG,
      actorRole: 'Administrator',

      addEvent: (e) => {
        const evt: AuthEvent = { ...e, id: uid() };
        const audit = toAudit(evt);
        set((s) => ({
          events: [evt, ...s.events].slice(0, 500),
          auditEvents: [audit, ...s.auditEvents].slice(0, 2000),
        }));
      },

      addAuditEvent: (e) => {
        const evt: AuditEvent = { ...e, id: uid() };
        set((s) => ({ auditEvents: [evt, ...s.auditEvents].slice(0, 2000) }));
      },

      acknowledgeAudit: (id) =>
        set((s) => ({ auditEvents: s.auditEvents.map((e) => (e.id === id ? { ...e, acknowledged: true } : e)) })),

      acknowledgeAll: () =>
        set((s) => ({ auditEvents: s.auditEvents.map((e) => ({ ...e, acknowledged: true })) })),

      clearEvents: () => set({ events: [], auditEvents: [] }),
      setConfig: (p) => set((s) => ({ config: { ...s.config, ...p } })),

      findById: (id) => get().users.find((u) => u.id === id),
      findByPin: (pin) => get().users.find((u) => u.pin === pin),
      findByRfid: (rfid) => get().users.find((u) => u.rfidCardId === rfid),
      findByName: (name) => get().users.find((u) => u.fullName === name),
      findByEmail: (email) => get().users.find((u) => u.email === email),

      can: (action) => can(get().actorRole, action),
      setActorRole: (role) => set({ actorRole: role }),

      createUser: (data) => {
        assertCan(get().actorRole, 'manage_users');
        if (get().findByPin(data.pin) && data.pin) throw new Error('PIN already in use.');
        if (get().findByRfid(data.rfidCardId) && data.rfidCardId) throw new Error('RFID already in use.');
        const user: User = {
          ...data,
          id: nextUserId(data.role, get().users),
          registeredAt: new Date().toISOString(),
        };
        set((s) => ({ users: [...s.users, user] }));
        get().addAuditEvent({
          timestamp: new Date().toISOString(),
          userId: user.id,
          identityLabel: user.fullName,
          method: 'System',
          category: 'admin_action',
          outcome: 'granted',
          reason: `User created (${user.role})`,
          doorStateAfter: useDoorStore.getState().status,
          severity: 'medium',
        });
        return user;
      },

      updateUser: (id, patch) => {
        assertCan(get().actorRole, 'manage_users');
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }));
        const u = get().findById(id);
        get().addAuditEvent({
          timestamp: new Date().toISOString(),
          userId: id,
          identityLabel: u?.fullName ?? id,
          method: 'System',
          category: 'admin_action',
          outcome: 'granted',
          reason: `User updated`,
          doorStateAfter: useDoorStore.getState().status,
          severity: 'low',
        });
      },

      deleteUser: (id) => {
        assertCan(get().actorRole, 'manage_users');
        const target = get().findById(id);
        if (!target) return;
        if (target.role === 'Administrator' && get().users.filter((u) => u.role === 'Administrator').length <= 1) {
          throw new Error('Cannot delete the last Administrator.');
        }
        set((s) => ({ users: s.users.filter((u) => u.id !== id) }));
        get().addAuditEvent({
          timestamp: new Date().toISOString(),
          userId: id,
          identityLabel: target.fullName,
          method: 'System',
          category: 'admin_action',
          outcome: 'granted',
          reason: `User deleted`,
          doorStateAfter: useDoorStore.getState().status,
          severity: 'high',
        });
      },

      toggleStatus: (id) => {
        assertCan(get().actorRole, 'manage_users');
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' } : u)) }));
      },

      togglePermission: (id, method) => {
        assertCan(get().actorRole, 'manage_credentials');
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, permissions: { ...u.permissions, [method]: !u.permissions[method] } } : u)) }));
      },

      resetPin: (id, pin) => {
        assertCan(get().actorRole, 'manage_credentials');
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, pin } : u)) }));
      },

      resetRfid: (id, cardId) => {
        assertCan(get().actorRole, 'manage_credentials');
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, rfidCardId: cardId } : u)) }));
      },

      revokeCard: (id) => {
        assertCan(get().actorRole, 'manage_credentials');
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, rfidCardId: '' } : u)) }));
        get().addAuditEvent({
          timestamp: new Date().toISOString(),
          userId: id,
          identityLabel: get().findById(id)?.fullName ?? id,
          method: 'System',
          category: 'credential_revoked',
          outcome: 'denied',
          reason: 'RFID card revoked by admin',
          doorStateAfter: useDoorStore.getState().status,
          severity: 'high',
        });
      },

      revokeBiometric: (id) => {
        assertCan(get().actorRole, 'manage_credentials');
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, biometricId: '' } : u)) }));
      },

      pruneExpiredGuests: () => {
        const now = Date.now();
        set((s) => ({
          users: s.users.map((u) => {
            if (u.role !== 'Guest' || !u.accessExpiresAt) return u;
            if (u.status === 'active' && new Date(u.accessExpiresAt).getTime() < now) {
              get().addAuditEvent({
                timestamp: new Date().toISOString(),
                userId: u.id,
                identityLabel: u.fullName,
                method: 'System',
                category: 'credential_revoked',
                outcome: 'denied',
                reason: 'Guest access expired — auto-deactivated',
                doorStateAfter: useDoorStore.getState().status,
                severity: 'medium',
              });
              return { ...u, status: 'inactive' };
            }
            return u;
          }),
        }));
      },
    }),
    {
      name: 'smartlock-users',
      version: 3,
      migrate: (persisted: any) => {
        if (!persisted) return persisted;
        const users = (persisted.users ?? []).map(backfill);
        const auditEvents: AuditEvent[] = persisted.auditEvents ?? (persisted.events ?? []).map(toAudit);
        return { ...persisted, users, auditEvents };
      },
      partialize: (s) => ({ users: s.users, events: s.events, auditEvents: s.auditEvents, config: s.config, actorRole: s.actorRole }),
    },
  ),
);