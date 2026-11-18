import type { EventCategory, Severity, AuthOutcome } from '../types';

const CATEGORY_SEVERITY: Record<EventCategory, Severity> = {
  auth_success: 'info',
  auth_failure: 'low',
  invalid_pin: 'medium',
  unauthorized_rfid: 'high',
  biometric_failure: 'medium',
  account_disabled: 'low',
  credential_revoked: 'high',
  lockout: 'high',
  door_locked: 'info',
  door_unlocked: 'info',
  door_auto_locked: 'info',
  door_jammed: 'critical',
  lockdown_engaged: 'critical',
  lockdown_released: 'medium',
  tamper_alert: 'critical',
  admin_action: 'medium',
};

export function severityFor(category: EventCategory): Severity {
  return CATEGORY_SEVERITY[category] ?? 'low';
}

export function categoryFromOutcome(
  outcome: AuthOutcome | 'locked' | 'unlocked' | 'jammed' | 'lockdown',
  method?: string,
): EventCategory {
  if (outcome === 'unregistered' && method === 'Biometric') return 'biometric_failure';
  switch (outcome) {
    case 'granted': return 'auth_success';
    case 'invalid_credentials': return 'invalid_pin';
    case 'unregistered': return 'unauthorized_rfid';
    case 'account_disabled': return 'account_disabled';
    case 'card_revoked': return 'credential_revoked';
    case 'locked_out': return 'lockout';
    case 'permission_denied': return 'auth_failure';
    case 'denied': return 'auth_failure';
    case 'expired': return 'credential_revoked';
    default: return 'auth_failure';
  }
}

export const SEVERITY_LABEL: Record<Severity, string> = {
  info: 'Info',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const SEVERITY_RANK: Record<Severity, number> = {
  info: 0, low: 1, medium: 2, high: 3, critical: 4,
};
