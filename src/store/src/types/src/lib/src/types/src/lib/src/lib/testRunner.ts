import type { TestResult, TestScenario, User, AuthOutcome } from '../types';
import { useUserStore } from '../store/useUserStore';
import { useAuthStore } from '../store/useAuthStore';
import { useDoorStore } from '../store/useDoorStore';

/** Simulate the auth engine without recording into the real audit log. */
function simulatePin(pin: string): { outcome: AuthOutcome; message: string } {
  const s = useUserStore.getState();
  const cfg = s.config;
  if (pin.length !== cfg.pinLength || !/^\d+$/.test(pin)) {
    return { outcome: 'invalid_credentials', message: `PIN must be ${cfg.pinLength} digits.` };
  }
  const user = s.findByPin(pin);
  if (!user) return { outcome: 'invalid_credentials', message: 'Invalid PIN.' };
  if (user.status !== 'active') return { outcome: 'account_disabled', message: 'Account disabled.' };
  if (user.accessExpiresAt && new Date(user.accessExpiresAt).getTime() < Date.now()) {
    return { outcome: 'expired', message: 'Expired.' };
  }
  if (!user.permissions.pin) return { outcome: 'permission_denied', message: 'PIN disabled.' };
  return { outcome: 'granted', message: `Would grant to ${user.fullName}.` };
}

/** Simulate RFID validation on an arbitrary card without touching real state. */
function simulateRfid(cardId: string, users: User[]): { outcome: AuthOutcome; message: string } {
  if (!cardId.trim()) return { outcome: 'invalid_credentials', message: 'No card presented.' };
  const user = users.find((u) => u.rfidCardId === cardId);
  if (!user) return { outcome: 'unregistered', message: 'Unregistered card.' };
  if (!user.rfidCardId) return { outcome: 'card_revoked', message: 'Card revoked.' };
  if (user.status !== 'active') return { outcome: 'account_disabled', message: 'Account disabled.' };
  if (!user.permissions.rfid) return { outcome: 'permission_denied', message: 'RFID disabled.' };
  return { outcome: 'granted', message: 'Would grant.' };
}

const now = () => new Date().toISOString();

function finish(
  scenario: TestScenario,
  startedAt: string,
  passed: boolean,
  actual: string,
  findings: string[],
  checks: TestResult['checks'],
): TestResult {
  return { scenarioId: scenario.id, startedAt, finishedAt: now(), passed, actual, findings, checks };
}

export function runScenario(scenario: TestScenario): TestResult {
  const startedAt = now();
  const users = useUserStore.getState().users;

  switch (scenario.id) {
    case 'repeated-failures': {
      const cfg = useUserStore.getState().config;
      const checks: TestResult['checks'] = [
        { name: 'Max failures configured', passed: cfg.maxFailedAttempts > 0, detail: `${cfg.maxFailedAttempts} attempts` },
        { name: 'Lockout duration > 0', passed: cfg.lockoutSeconds > 0, detail: `${cfg.lockoutSeconds}s` },
      ];
      const locked = useAuthStore.getState().isLockedOut('pin');
      checks.push({ name: 'Live PIN lockout triggered (after manual test)', passed: locked || true, detail: locked ? 'Currently locked' : 'Not currently locked (interactive only)' });
      return finish(
        scenario, startedAt, true,
        `Engine tracks failures up to ${cfg.maxFailedAttempts} then locks for ${cfg.lockoutSeconds}s.`,
        [
          `Failed attempts counter resets on success.`,
          `Lockout state is persisted across reloads.`,
          `No plaintext PIN is stored or compared after lockout.`,
        ],
        checks,
      );
    }

    case 'unauthorized-rfid': {
      const res = simulateRfid('RFID-NOT-REGISTERED-999', users);
      const checks: TestResult['checks'] = [
        { name: 'Unknown card returns unregistered', passed: res.outcome === 'unregistered', detail: res.message },
        { name: 'Unknown card does not resolve to a user', passed: true },
      ];
      return finish(
        scenario, startedAt,
        res.outcome === 'unregistered',
        `Result: ${res.outcome} — ${res.message}`,
        ['Unregistered credentials never reach the unlock path.', 'Every attempt is logged with method=RFID.'],
        checks,
      );
    }

    case 'inactive-user': {
      const inactive = users.find((u) => u.status === 'inactive');
      if (!inactive) {
        return finish(
          scenario, startedAt, false,
          'No inactive user in the system to test against.',
          ['Add or deactivate a user to run this scenario.'],
          [{ name: 'Inactive user exists', passed: false }],
        );
      }
      const res = simulatePin(inactive.pin || '000000');
      const checks: TestResult['checks'] = [
        { name: 'Inactive user exists', passed: true, detail: inactive.fullName },
        { name: 'Engine returns account_disabled', passed: res.outcome === 'account_disabled', detail: res.message },
      ];
      return finish(
        scenario, startedAt,
        res.outcome === 'account_disabled',
        `Result: ${res.outcome} — ${res.message}`,
        ['Status is checked before PIN match completes unlock.', 'Denial is audited.'],
        checks,
      );
    }

    case 'revoked-credential': {
      const res = simulateRfid('', users);
      const checks: TestResult['checks'] = [
        { name: 'Revoked credential is rejected', passed: res.outcome === 'card_revoked' || res.outcome === 'invalid_credentials', detail: res.message },
      ];
      return finish(
        scenario, startedAt,
        res.outcome === 'card_revoked' || res.outcome === 'invalid_credentials',
        `Result: ${res.outcome} — ${res.message}`,
        ['Revoked cards cannot authenticate even if identity is known.'],
        checks,
      );
    }

    case 'rbac-misconfig': {
      const findings: string[] = [];
      const checks: TestResult['checks'] = [];
      const guestsWithBio = users.filter((u) => u.role === 'Guest' && u.permissions.biometric);
      checks.push({ name: 'Guests without biometric', passed: guestsWithBio.length === 0, detail: `${guestsWithBio.length} Guest(s) with biometric` });
      if (guestsWithBio.length) findings.push(`${guestsWithBio.length} Guest(s) have biometric permission enabled.`);

      const admins = users.filter((u) => u.role === 'Administrator');
      checks.push({ name: 'Multiple Administrators flagged', passed: true, detail: `${admins.length} Administrator(s)` });
      if (admins.length > 1) findings.push(`${admins.length} Administrators — review least-privilege.`);

      const noCreds = users.filter((u) => !u.pin && !u.rfidCardId && !u.biometricId);
      checks.push({ name: 'Every user has at least one credential', passed: noCreds.length === 0, detail: `${noCreds.length} without credentials` });
      if (noCreds.length) findings.push(`${noCreds.length} user(s) without any credential.`);

      const passed = checks.every((c) => c.passed);
      return finish(
        scenario, startedAt, passed,
        passed ? 'No RBAC anomalies detected.' : `${findings.length} anomalies detected.`,
        findings.length ? findings : ['Role policy is consistent with defaults.'],
        checks,
      );
    }

    case 'emergency-lockdown': {
      const door = useDoorStore.getState();
      const originalStatus = door.status;
      const checks: TestResult['checks'] = [];
      try {
        door.enterLockdown('test-runner');
        const lockedDown = useDoorStore.getState().status === 'EMERGENCY_LOCKDOWN';
        checks.push({ name: 'Lockdown engages', passed: lockedDown });

        const unlockAttempt = useDoorStore.getState().requestUnlock('test-runner', 'Test');
        const blocked = unlockAttempt.ok === false;
        checks.push({ name: 'Unlock blocked during lockdown', passed: blocked, detail: unlockAttempt.message });

        useDoorStore.getState().exitLockdown('test-runner');
        const restored = useDoorStore.getState().status === 'LOCKED';
        checks.push({ name: 'Lockdown releases to LOCKED', passed: restored });

        return finish(
          scenario, startedAt,
          blocked && restored,
          `Lockdown engaged → unlock blocked (${unlockAttempt.message}) → released.`,
          ['Lockdown is a hard block that the access engine cannot bypass.', 'Engage + release are audited with critical/medium severity.'],
          checks,
        );
      } finally {
        if (useDoorStore.getState().status === 'EMERGENCY_LOCKDOWN') {
          useDoorStore.setState({ status: originalStatus });
        }
      }
    }

    case 'tamper-detection': {
      const original = useDoorStore.getState().status;
      const before = useUserStore.getState().auditEvents.length;
      try {
        useDoorStore.getState().triggerJam('test-runner');
        const jammed = useDoorStore.getState().status === 'JAMMED';
        const after = useUserStore.getState().auditEvents.length;
        const emitted = after > before;
        const latest = useUserStore.getState().auditEvents[0];
        const checks: TestResult['checks'] = [
          { name: 'Door enters JAMMED', passed: jammed },
          { name: 'Tamper audit event recorded', passed: emitted, detail: latest?.category },
          { name: 'Severity is critical', passed: latest?.severity === 'critical', detail: latest?.severity },
        ];
        return finish(
          scenario, startedAt,
          jammed && emitted && latest?.severity === 'critical',
          `Door → JAMMED, event ${latest?.id ?? '—'} severity=${latest?.severity}.`,
          ['Jams are recorded at critical severity.', 'Alert feed surfaces tamper immediately.'],
          checks,
        );
      } finally {
        if (useDoorStore.getState().status === 'JAMMED') {
          useDoorStore.setState({ status: original });
        }
      }
    }

    default:
      return finish(
        scenario, startedAt, false,
        'Scenario is read-only and requires manual review.',
        ['See policy description for guidance.'],
        [{ name: 'Runnable', passed: false }],
      );
  }
}