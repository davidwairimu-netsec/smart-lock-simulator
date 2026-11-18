import type {
  AccessEvent,
  ActivityPoint,
  MethodStat,
  SecurityAlert,
  User,
} from '../types';

// DEMO DATA ONLY — not real security credentials.
export const DEMO_USERS: User[] = [
  {
    id: 'ADM001',
    fullName: 'System Administrator',
    email: 'admin@smartlock.local',
    role: 'Administrator',
    pin: '123456',
    rfidCardId: 'RFID-ADM-001',
    biometricId: 'ADM001',
    permissions: { pin: true, rfid: true, biometric: true },
    status: 'active',
    registeredAt: '2024-01-15T09:00:00.000Z',
  },
  {
    id: 'STF001',
    fullName: 'John Kamau',
    email: 'john.kamau@smartlock.local',
    role: 'Staff',
    pin: '456789',
    rfidCardId: 'RFID-STF-001',
    biometricId: 'STF001',
    permissions: { pin: true, rfid: true, biometric: true },
    status: 'active',
    registeredAt: '2024-02-20T08:30:00.000Z',
  },
  {
    id: 'GST001',
    fullName: 'Mary Wanjiku',
    email: 'mary.wanjiku@smartlock.local',
    role: 'Guest',
    pin: '789012',
    rfidCardId: 'RFID-GST-001',
    biometricId: '',
    permissions: { pin: true, rfid: true, biometric: false },
    status: 'active',
    registeredAt: '2024-03-05T10:15:00.000Z',
    accessExpiresAt: '2025-12-31T23:59:59.000Z',
  },
];

const now = Date.now();
const iso = (minsAgo: number) =>
  new Date(now - minsAgo * 60_000).toISOString();

export const DEMO_EVENTS: AccessEvent[] = [
  { id: 'evt-1', timestamp: iso(2), userId: 'ADM001', identityLabel: 'System Administrator', method: 'PIN', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-2', timestamp: iso(14), userId: 'STF001', identityLabel: 'John Kamau', method: 'RFID', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-3', timestamp: iso(23), userId: null, identityLabel: 'Unknown PIN', method: 'PIN', result: 'denied', reason: 'Invalid PIN', doorStateAfter: 'locked' },
  { id: 'evt-4', timestamp: iso(41), userId: 'GST001', identityLabel: 'Mary Wanjiku', method: 'PIN', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-5', timestamp: iso(58), userId: null, identityLabel: 'Unknown card', method: 'RFID', result: 'denied', reason: 'Unregistered card', doorStateAfter: 'locked' },
  { id: 'evt-6', timestamp: iso(72), userId: 'STF001', identityLabel: 'John Kamau', method: 'Biometric', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-7', timestamp: iso(95), userId: null, identityLabel: 'Unknown PIN', method: 'PIN', result: 'denied', reason: 'Invalid PIN', doorStateAfter: 'locked' },
];

export const DEMO_ALERTS: SecurityAlert[] = [
  { id: 'alt-1', timestamp: iso(23), severity: 'warning', title: 'Repeated failed PIN attempts', description: '2 failed PIN attempts recorded in the last hour.', acknowledged: false },
  { id: 'alt-2', timestamp: iso(58), severity: 'critical', title: 'Unauthorised RFID card', description: 'An unregistered card was presented at the reader.', acknowledged: false },
];

export const DEMO_METHOD_STATS: MethodStat[] = [
  { method: 'PIN', count: 4 },
  { method: 'RFID', count: 2 },
  { method: 'Biometric', count: 1 },
];

export const DEMO_ACTIVITY: ActivityPoint[] = [
  { label: '00:00', granted: 1, denied: 0 },
  { label: '04:00', granted: 0, denied: 1 },
  { label: '08:00', granted: 2, denied: 1 },
  { label: '12:00', granted: 1, denied: 0 },
  { label: '16:00', granted: 2, denied: 2 },
  { label: '20:00', granted: 1, denied: 1 },
];