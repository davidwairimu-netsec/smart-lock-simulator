import { describe, it, expect, beforeEach } from 'vitest';
import { useDoorStore } from '../store/useDoorStore';

beforeEach(() => {
  localStorage.clear();
  useDoorStore.setState({ status: 'LOCKED', unlockExpiresAt: null });
});

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

describe('door state machine', () => {
  it('starts LOCKED', () => {
    expect(useDoorStore.getState().status).toBe('LOCKED');
  });
  it('unlocks then transitions to UNLOCKED', async () => {
    const res = useDoorStore.getState().requestUnlock('Admin');
    expect(res.ok).toBe(true);
    await wait(1500);
    expect(useDoorStore.getState().status).toBe('UNLOCKED');
  });
  it('rejects unlock when already unlocked', async () => {
    useDoorStore.getState().requestUnlock('Admin');
    await wait(1500);
    const second = useDoorStore.getState().requestUnlock('Admin');
    expect(second.ok).toBe(false);
  });
  it('blocks unlock while in lockdown', () => {
    useDoorStore.getState().enterLockdown('Admin');
    expect(useDoorStore.getState().status).toBe('EMERGENCY_LOCKDOWN');
    const res = useDoorStore.getState().requestUnlock('Admin');
    expect(res.ok).toBe(false);
  });
  it('releases lockdown back to LOCKED', () => {
    useDoorStore.getState().enterLockdown('Admin');
    useDoorStore.getState().exitLockdown('Admin');
    expect(useDoorStore.getState().status).toBe('LOCKED');
  });
});
