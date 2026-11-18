// ============================================================
// Core domain types for the Smart Lock Simulator
// ============================================================

export type UserRole = 'Administrator' | 'Staff' | 'Guest';
export type AccountStatus = 'active' | 'inactive';
export type AuthMethod = 'PIN' | 'RFID' | 'Biometric';
export type AccessResult = 'granted' | 'denied';
export type DoorState = 'locked' | 'unlocked';
export type SystemMode = 'normal' | 'lockdown';
export type AlertSeverity = 'info' | 'warning' | 'critical';

export type AuthPermission = {
  pin: boolean;
  rfid: boolean;
  biometric: boolean;
};

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  pin: string;
  rfidCardId: string;
  biometricId: string;
  permissions: AuthPermission;
  status: AccountStatus;
  registeredAt: string;
  accessExpiresAt?: string;
}

export interface AccessEvent {
  id: string;
  timestamp: string;
  userId: string | null;
  identityLabel: string;
  method: AuthMethod;
  result: AccessResult;
  reason?: string;
  doorStateAfter: DoorState;
}

export interface SecurityAlert {
  id: string;
  timestamp: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  acknowledged: boolean;
}

export interface DoorStatus {
  state: DoorState;
  lastChangedAt: string | null;
  lastChangedBy: string | null;
  autoRelockSeconds: number;
}

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  successfulAttempts: number;
  failedAttempts: number;
  totalAttempts: number;
  activeAlerts: number;
}

export interface MethodStat { method: AuthMethod; count: number; }
export interface ActivityPoint { label: string; granted: number; denied: number; }

// ── Phase 2: door lifecycle ─────────────────────────────────
export type DoorLifecycleState =
  | 'LOCKED'
  | 'UNLOCKED'
  | 'LOCKING'
  | 'UNLOCKING'
  | 'JAMMED'
  | 'EMERGENCY_LOCKDOWN';

export interface DoorConfig {
  autoRelockSeconds: number;
  transitionMs: number;
  jamProbability: number;
}

export interface DoorLogEvent {
  id: string;
  timestamp: string;
  action: 'lock' | 'unlock' | 'auto-relock' | 'jam' | 'lockdown' | 'lockdown-release';
  actor: string;
  reason?: string;
}

// ── Phase 3: authentication ─────────────────────────────────
export type AuthOutcome =
  | 'granted'
  | 'denied'
  | 'invalid_credentials'
  | 'account_disabled'
  | 'card_revoked'
  | 'locked_out'
  | 'expired'
  | 'permission_denied'
  | 'unregistered';

export interface AuthResult {
  outcome: AuthOutcome;
  message: string;
  user?: User;
  method: AuthMethod;
  timestamp: string;
}

export interface AuthEvent {
  id: string;
  timestamp: string;
  userId: string | null;
  identityLabel: string;
  method: AuthMethod;
  outcome: AuthOutcome;
  reason?: string;
}

export interface AuthConfig {
  maxFailedAttempts: number;
  lockoutSeconds: number;
  pinLength: number;
}

export interface LockoutState {
  failedAttempts: number;
  lockedUntil: number | null;
}

// ── Phase 4: RBAC ───────────────────────────────────────────
export type RbacAction =
  | 'view_dashboard'
  | 'view_logs'
  | 'manage_users'
  | 'manage_credentials'
  | 'manage_access_policy'
  | 'manage_settings'
  | 'trigger_lockdown'
  | 'unlock_door'
  | 'view_own_history';

// ── Phase 5: audit + severity ───────────────────────────────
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

// ── Phase 6: testing lab ────────────────────────────────────
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface TestScenario {
  id: string;
  title: string;
  objective: string;
  description: string;
  risk: RiskLevel;
  vulnerability: string;
  impact: string;
  detection: string;
  mitigation: string;
  expected: string;
  runnable: boolean;
}

export interface TestResult {
  scenarioId: string;
  startedAt: string;
  finishedAt: string;
  passed: boolean;
  actual: string;
  findings: string[];
  checks: { name: string; passed: boolean; detail?: string }[];
}

// ── Phase 7: system settings ────────────────────────────────
export type DefaultDoorState = 'LOCKED' | 'UNLOCKED';
export type LockdownBehavior = 'block_all' | 'allow_admin_pin';

export interface DoorSettings {
  autoRelockEnabled: boolean;
  autoRelockSeconds: number;
  defaultState: DefaultDoorState;
  lockdownBehavior: LockdownBehavior;
  tamperSimulationEnabled: boolean;
}

export interface AuthSettings {
  maxFailedAttempts: number;
  lockoutSeconds: number;
  pinLength: number;
  enabledMethods: { pin: boolean; rfid: boolean; biometric: boolean };
  guestDefaultExpiryDays: number;
}

export interface NotificationSettings {
  onFailedAuth: boolean;
  onRepeatedFailures: boolean;
  onUnauthorizedCard: boolean;
  onTamper: boolean;
  onLockdown: boolean;
}

export interface SettingsSnapshot {
  door: DoorSettings;
  auth: AuthSettings;
  notifications: NotificationSettings;
  exportedAt: string;
  version: string;
}
