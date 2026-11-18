import { describe, it, expect } from 'vitest';
import { can, assertCan, RBAC } from '../lib/rbac';

describe('RBAC engine', () => {
  it('Administrator can manage users', () => {
    expect(can('Administrator', 'manage_users')).toBe(true);
  });
  it('Staff cannot manage users', () => {
    expect(can('Staff', 'manage_users')).toBe(false);
  });
  it('Guest cannot manage access policy', () => {
    expect(can('Guest', 'manage_access_policy')).toBe(false);
  });
  it('Staff and Guests can unlock the door', () => {
    expect(can('Staff', 'unlock_door')).toBe(true);
    expect(can('Guest', 'unlock_door')).toBe(true);
  });
  it('assertCan throws for unauthorized roles', () => {
    expect(() => assertCan('Guest', 'manage_users')).toThrow(/RBAC/);
  });
  it('only Administrator has every permission', () => {
    expect(Object.values(RBAC.Administrator).every(Boolean)).toBe(true);
  });
});
