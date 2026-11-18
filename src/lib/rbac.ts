import type { RbacAction, UserRole } from '../types';

export const RBAC: Record<UserRole, Record<RbacAction, boolean>> = {
  Administrator: {
    view_dashboard: true,
    view_logs: true,
    manage_users: true,
    manage_credentials: true,
    manage_access_policy: true,
    manage_settings: true,
    trigger_lockdown: true,
    unlock_door: true,
    view_own_history: true,
  },
  Staff: {
    view_dashboard: true,
    view_logs: false,
    manage_users: false,
    manage_credentials: false,
    manage_access_policy: false,
    manage_settings: false,
    trigger_lockdown: false,
    unlock_door: true,
    view_own_history: true,
  },
  Guest: {
    view_dashboard: false,
    view_logs: false,
    manage_users: false,
    manage_credentials: false,
    manage_access_policy: false,
    manage_settings: false,
    trigger_lockdown: false,
    unlock_door: true,
    view_own_history: true,
  },
};

export function can(role: UserRole, action: RbacAction): boolean {
  return RBAC[role]?.[action] ?? false;
}

export function assertCan(role: UserRole, action: RbacAction, who = 'actor') {
  if (!can(role, action)) {
    throw new Error(`RBAC: ${who} (${role}) is not allowed to ${action}.`);
  }
}
