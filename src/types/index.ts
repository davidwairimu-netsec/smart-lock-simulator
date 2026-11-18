export type UserRole = 'Administrator' | 'Staff' | 'Guest';
export type AccountStatus = 'active' | 'inactive';
export type AuthMethod = 'PIN' | 'RFID' | 'Biometric';
export type AccessResult = 'granted' | 'denied';
export type DoorState = 'locked' | 'unlocked';
export type SystemMode = 'normal' | 'lockdown';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AuthPermission = { pin: boolean; rfid: boolean; biometric: boolean; };
export interface User { id: string; fullName: string; role: UserRole; pin: string; rfidCardId: string; permissions: AuthPermission; status: AccountStatus; registeredAt: string; accessExpiresAt?: string; }
export interface AccessEvent { id: string; timestamp: string; userId: string | null; identityLabel: string; method: AuthMethod; result: AccessResult; reason?: string; doorStateAfter: DoorState; }
export interface SecurityAlert { id: string; timestamp: string; severity: AlertSeverity; title: string; description: string; acknowledged: boolean; }
export interface DoorStatus { state: DoorState; lastChangedAt: string | null; lastChangedBy: string | null; autoRelockSeconds: number; }
export interface DashboardStats { totalUsers: number; activeUsers: number; successfulAttempts: number; failedAttempts: number; totalAttempts: number; activeAlerts: number; }
export interface MethodStat { method: AuthMethod; count: number; }
export interface ActivityPoint { label: string; granted: number; denied: number; }
// append to src/types/index.ts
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

// ── Phase 3: authentication types ────────────────────────────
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

// ── Phase 4: RBAC types ──────────────────────────────────────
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