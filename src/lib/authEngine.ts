import { useSettingsStore } from '../store/useSettingsStore';
import type { AuthMethod, AuthResult, User } from '../types';
import { useUserStore } from '../store/useUserStore';
import { useAuthStore } from '../store/useAuthStore';
import { useDoorStore } from '../store/useDoorStore';

function guardEnabled(method: 'pin' | 'rfid' | 'biometric'): AuthResult | null {
  const enabled = useSettingsStore.getState().auth.enabledMethods[method];
  if (!enabled) {
    return finalize(
      baseResult(
        method === 'pin' ? 'PIN' : method === 'rfid' ? 'RFID' : 'Biometric',
        'permission_denied',
        `${method.toUpperCase()} authentication is disabled in System Settings.`,
      ),
    );
  }
  return null;
}

function baseResult(
  method: AuthMethod,
  outcome: AuthResult['outcome'],
  message: string,
  user?: User,
): AuthResult {
  return { method, outcome, message, user, timestamp: new Date().toISOString() };
}

function checkAccountAndPermissions(user: User, method: AuthMethod): AuthResult | null {
  if (user.status !== 'active') {
    return baseResult(method, 'account_disabled', 'Account is disabled.', user);
  }
  if (user.accessExpiresAt && new Date(user.accessExpiresAt).getTime() < Date.now()) {
    return baseResult(method, 'expired', 'Access has expired.', user);
  }
  const permKey = method === 'PIN' ? 'pin' : method === 'RFID' ? 'rfid' : 'biometric';
  if (!user.permissions[permKey]) {
    return baseResult(method, 'permission_denied', `${method} access not permitted.`, user);
  }
  return null;
}

function attemptUnlock(user: User): AuthResult | null {
  const door = useDoorStore.getState();
  const res = door.requestUnlock(user.fullName, `${user.role} authenticated`);
  if (!res.ok) {
    return baseResult('PIN', 'denied', `Access denied: ${res.message}`, user);
  }
  return null;
}

function finalize(result: AuthResult): AuthResult {
  useAuthStore.getState().setLastResult(result);
  useUserStore.getState().addEvent({
    timestamp: result.timestamp,
    userId: result.user?.id ?? null,
    identityLabel: result.user?.fullName ?? 'Unknown',
    method: result.method,
    outcome: result.outcome,
    reason: result.outcome === 'granted' ? undefined : result.message,
  });
  return result;
}

function fail(method: AuthMethod, outcome: AuthResult['outcome'], message: string, user?: User): AuthResult {
  const cfg = useUserStore.getState().config;
  const key = method === 'PIN' ? 'pin' : method === 'RFID' ? 'rfid' : 'biometric';
  useAuthStore.getState().recordFailure(key, cfg.maxFailedAttempts, cfg.lockoutSeconds);
  return finalize(baseResult(method, outcome, message, user));
}

function guardLockout(method: AuthMethod): AuthResult | null {
  const key = method === 'PIN' ? 'pin' : method === 'RFID' ? 'rfid' : 'biometric';
  if (useAuthStore.getState().isLockedOut(key)) {
    const secs = useAuthStore.getState().remainingLockout(key);
    return finalize(
      baseResult(method, 'locked_out', `Authentication locked. Try again in ${secs}s.`),
    );
  }
  return null;
}

export function authenticatePin(pin: string): AuthResult {
  const lock = guardLockout('PIN');
  if (lock) return lock;

  const cfg = useUserStore.getState().config;
  if (pin.length !== cfg.pinLength || !/^\d+$/.test(pin)) {
    return fail('PIN', 'invalid_credentials', `PIN must be ${cfg.pinLength} digits.`);
  }

  const user = useUserStore.getState().findByPin(pin);
  if (!user) return fail('PIN', 'invalid_credentials', 'Invalid PIN.');

  const block = checkAccountAndPermissions(user, 'PIN');
  if (block) return fail('PIN', block.outcome, block.message, user);

  const unlockErr = attemptUnlock(user);
  if (unlockErr) return finalize(unlockErr);

  useAuthStore.getState().resetFailures('pin');
  return finalize(baseResult('PIN', 'granted', `Access granted to ${user.fullName}.`, user));
}

export function authenticateRfid(cardId: string): AuthResult {
  const lock = guardLockout('RFID');
  if (lock) return lock;

  if (!cardId.trim()) {
    return fail('RFID', 'invalid_credentials', 'No card presented.');
  }

  const user = useUserStore.getState().findByRfid(cardId);
  if (!user) return fail('RFID', 'unregistered', 'Unregistered card.');

  const block = checkAccountAndPermissions(user, 'RFID');
  if (block) {
    if (user.rfidCardId === '' || !user.permissions.rfid) {
      return fail('RFID', 'card_revoked', 'Card revoked or not permitted.', user);
    }
    return fail('RFID', block.outcome, block.message, user);
  }

  const unlockErr = attemptUnlock(user);
  if (unlockErr) return finalize({ ...unlockErr, method: 'RFID' });

  useAuthStore.getState().resetFailures('rfid');
  return finalize(baseResult('RFID', 'granted', `Access granted to ${user.fullName}.`, user));
}

export function authenticateBiometric(fingerprintId: string): AuthResult {
  const lock = guardLockout('Biometric');
  if (lock) return lock;

  const user = useUserStore.getState().findByName(fingerprintId);
  if (!user) return fail('Biometric', 'unregistered', 'Fingerprint not recognised.');

  const block = checkAccountAndPermissions(user, 'Biometric');
  if (block) return fail('Biometric', block.outcome, block.message, user);

  const unlockErr = attemptUnlock(user);
  if (unlockErr) return finalize({ ...unlockErr, method: 'Biometric' });

  useAuthStore.getState().resetFailures('biometric');
  return finalize(baseResult('Biometric', 'granted', `Access granted to ${user.fullName}.`, user));
}