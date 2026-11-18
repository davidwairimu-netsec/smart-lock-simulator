import { describe, it, expect, beforeEach } from 'vitest';
import { authenticatePin, authenticateRfid, authenticateBiometric } from '../lib/authEngine';
import { useAuthStore } from '../store/useAuthStore';
import { useDoorStore } from '../store/useDoorStore';
import { useUserStore } from '../store/useUserStore';

beforeEach(() => {
  localStorage.clear();
  useAuthStore.setState({
    pin: { failedAttempts: 0, lockedUntil: null },
    rfid: { failedAttempts: 0, lockedUntil: null },
    biometric: { failedAttempts: 0, lockedUntil: null },
    lastResult: null,
  });
  useDoorStore.setState({ status: 'LOCKED', unlockExpiresAt: null });
  useUserStore.setState({ config: { maxFailedAttempts: 3, lockoutSeconds: 30, pinLength: 6 } });
});

describe('PIN authentication', () => {
  it('grants access with a valid PIN', () => {
    const r = authenticatePin('123456');
    expect(r.outcome).toBe('granted');
  });
  it('rejects an invalid PIN', () => {
    const r = authenticatePin('999999');
    expect(r.outcome).toBe('invalid_credentials');
  });
  it('rejects a PIN of wrong length', () => {
    const r = authenticatePin('123');
    expect(r.outcome).toBe('invalid_credentials');
  });
  it('locks out after max failed attempts', () => {
    authenticatePin('000000');
    authenticatePin('000000');
    authenticatePin('000000');
    const r = authenticatePin('123456');
    expect(r.outcome).toBe('locked_out');
  });
});

describe('RFID authentication', () => {
  it('grants access with a registered card', () => {
    const r = authenticateRfid('RFID-ADM-001');
    expect(r.outcome).toBe('granted');
  });
  it('rejects an unregistered card', () => {
    const r = authenticateRfid('RFID-NOT-REAL');
    expect(r.outcome).toBe('unregistered');
  });
  it('rejects an empty card id', () => {
    const r = authenticateRfid('');
    expect(r.outcome).toBe('invalid_credentials');
  });
});

describe('Biometric authentication', () => {
  it('grants access to a registered user', () => {
    const r = authenticateBiometric('System Administrator');
    expect(r.outcome).toBe('granted');
  });
  it('rejects an unknown fingerprint', () => {
    const r = authenticateBiometric('Unknown Finger');
    expect(r.outcome).toBe('unregistered');
  });
});
