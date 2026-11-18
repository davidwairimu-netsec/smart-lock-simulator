import { useState } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useUserStore } from '../store/useUserStore';
import { RBAC } from '../lib/rbac';
import type { RbacAction, UserRole } from '../types';

const ROLE_META: Record<UserRole, { blurb: string; tone: 'accent' | 'neutral' | 'warning' }> = {
  Administrator: { blurb: 'Full system management.', tone: 'accent' },
  Staff: { blurb: 'Door access, no admin rights.', tone: 'neutral' },
  Guest: { blurb: 'Limited, time-bound access.', tone: 'warning' },
};

const ACTION_LABEL: Record<RbacAction, string> = {
  view_dashboard: 'View dashboard',
  view_logs: 'View logs',
  manage_users: 'Manage users',
  manage_credentials: 'Manage credentials',
  manage_access_policy: 'Manage access policy',
  manage_settings: 'Manage settings',
  trigger_lockdown: 'Trigger lockdown',
  unlock_door: 'Unlock door',
  view_own_history: 'View own history',
};

export function AccessControl() {
  const can = useUserStore((s) => s.can);
  const [matrix, setMatrix] = useState(RBAC);

  const toggle = (role: UserRole, action: RbacAction) => {
    if (!can('manage_access_policy')) return;
    if (role === 'Administrator' && action === 'manage_access_policy') return; // prevent self-lockout
    setMatrix((m) => ({ ...m, [role]: { ...m[role], [action]: !m[role][action] } }));
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Access Control" description="Role-based access control. Effective immediately; enforced by the store." icon={<ShieldCheck size={18} />} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {(Object.keys(ROLE_META) as UserRole[]).map((role) => (
          <Card key={role}>
            <CardHeader title={role} subtitle={ROLE_META[role].blurb} />
            <CardBody>
              <Badge tone={ROLE_META[role].tone}>{Object.values(matrix[role]).filter(Boolean).length} permissions</Badge>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Permission Matrix"
          subtitle="Toggle cells to change policy (requires manage_access_policy)"
          icon={<Lock size={16} />}
          action={!can('manage_access_policy') && <Badge tone="warning">read-only</Badge>}
        />
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border-soft)] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Action</th>
                  {(Object.keys(ROLE_META) as UserRole[]).map((r) => <th key={r} className="px-5 py-3 font-medium">{r}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-soft)]">
                {(Object.keys(ACTION_LABEL) as RbacAction[]).map((a) => (
                  <tr key={a} className="hover:bg-slate-800/30">
                    <td className="px-5 py-3 text-slate-300">{ACTION_LABEL[a]}</td>
                    {(Object.keys(ROLE_META) as UserRole[]).map((r) => (
                      <td key={r} className="px-5 py-3">
                        <input
                          type="checkbox"
                          checked={matrix[r][a]}
                          disabled={!can('manage_access_policy') || (r === 'Administrator' && a === 'manage_access_policy')}
                          onChange={() => toggle(r, a)}
                          className="h-4 w-4 accent-sky-500 disabled:opacity-40"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
