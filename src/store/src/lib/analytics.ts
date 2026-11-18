import type { AuditEvent, AuthMethod } from '../types';
import type { Severity } from '../types';
import { SEVERITY_RANK } from './severity';

export function countByCategory(events: AuditEvent[]) {
  const map = new Map<string, number>();
  for (const e of events) map.set(e.category, (map.get(e.category) ?? 0) + 1);
  return Array.from(map, ([category, count]) => ({ category, count }));
}

export function authSplit(events: AuditEvent[]) {
  let granted = 0, failed = 0;
  for (const e of events) {
    if (e.category === 'auth_success') granted++;
    else if (e.category.startsWith('auth_') || ['invalid_pin', 'unauthorized_rfid', 'biometric_failure', 'account_disabled', 'credential_revoked', 'lockout'].includes(e.category)) failed++;
  }
  return { granted, failed };
}

export function methodUsage(events: AuditEvent[]) {
  const map = new Map<AuthMethod, number>();
  for (const e of events) {
    if (e.method === 'System') continue;
    map.set(e.method, (map.get(e.method) ?? 0) + 1);
  }
  return Array.from(map, ([method, count]) => ({ method, count }));
}

export function hourlyActivity(events: AuditEvent[]) {
  // Last 12 buckets, each 2h
  const buckets = Array.from({ length: 12 }, (_, i) => ({ label: `${String(i * 2).padStart(2, '0')}h`, granted: 0, denied: 0 }));
  for (const e of events) {
    const h = new Date(e.timestamp).getHours();
    const idx = Math.floor(h / 2) % 12;
    const isGranted = e.category === 'auth_success';
    if (isGranted) buckets[idx].granted++;
    else if (e.category.startsWith('auth_') || ['invalid_pin', 'unauthorized_rfid', 'biometric_failure', 'account_disabled', 'credential_revoked', 'lockout'].includes(e.category)) buckets[idx].denied++;
  }
  return buckets;
}

export function dailyActivity(events: AuditEvent[]) {
  const map = new Map<string, { granted: number; denied: number }>();
  for (const e of events) {
    const day = e.timestamp.slice(0, 10);
    const cur = map.get(day) ?? { granted: 0, denied: 0 };
    if (e.category === 'auth_success') cur.granted++;
    else if (e.category.startsWith('auth_') || ['invalid_pin', 'unauthorized_rfid', 'biometric_failure', 'account_disabled', 'credential_revoked', 'lockout'].includes(e.category)) cur.denied++;
    map.set(day, cur);
  }
  return Array.from(map, ([label, v]) => ({ label, ...v })).sort((a, b) => a.label.localeCompare(b.label)).slice(-7);
}

export function failuresByUser(events: AuditEvent[]) {
  const map = new Map<string, number>();
  for (const e of events) {
    if (e.category === 'auth_success' || e.method === 'System') continue;
    const key = e.identityLabel || 'Unknown';
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map, ([user, count]) => ({ user, count })).sort((a, b) => b.count - a.count).slice(0, 6);
}

export function activeAlerts(events: AuditEvent[], threshold: Severity = 'high') {
  const min = SEVERITY_RANK[threshold];
  return events.filter((e) => !e.acknowledged && SEVERITY_RANK[e.severity] >= min);
}

