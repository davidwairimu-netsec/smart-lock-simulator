// ── Phase 5: unified audit + analytics types ────────────────
export type EventCategory =
  | 'auth_success'
  | 'auth_failure'
  | 'invalid_pin'
  | 'unauthorized_rfid'
  | 'biometric_failure'
  | 'account_disabled'
  | 'credential_revoked'
  | 'lockout'
  | 'door_locked'
  | 'door_unlocked'
  | 'door_auto_locked'
  | 'door_jammed'
  | 'lockdown_engaged'
  | 'lockdown_released'
  | 'tamper_alert'
  | 'admin_action';

export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical';

export interface AuditEvent {
  id: string;
  timestamp: string;
  userId: string | null;
  identityLabel: string;
  method: AuthMethod | 'System';
  category: EventCategory;
  outcome: AuthOutcome | 'locked' | 'unlocked' | 'jammed' | 'lockdown';
  reason?: string;
  doorStateAfter: DoorLifecycleState;
  severity: Severity;
  acknowledged?: boolean;
}