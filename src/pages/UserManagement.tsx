import { useMemo, useState } from 'react';
import { Users, Plus, Search } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { useUserStore } from '../store/useUserStore';
import { UserFormModal, type UserDraft } from '../components/users/UserFormModal';
import { UserDrawer } from '../components/users/UserDrawer';
import { formatDate } from '../lib/format';
import type { User, UserRole } from '../types';

export function UserManagement() {
  const users = useUserStore((s) => s.users);
  const can = useUserStore((s) => s.can);
  const createUser = useUserStore((s) => s.createUser);
  const updateUser = useUserStore((s) => s.updateUser);

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | UserRole>('All');
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [viewing, setViewing] = useState<User | null>(null);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return u.fullName.toLowerCase().includes(q) || u.id.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, query, roleFilter]);

  const handleCreate = (d: UserDraft) => {
    try {
      createUser({ ...d, status: 'active' });
      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e.message };
    }
  };

  const handleUpdate = (id: string, d: UserDraft) => {
    try {
      updateUser(id, { ...d, accessExpiresAt: d.accessExpiresAt || undefined });
      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e.message };
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Register users, assign credentials, and manage account lifecycle."
        icon={<Users size={18} />}
        actions={
          <Button size="sm" disabled={!can('manage_users')} onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Add User
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-[var(--color-border-soft)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID or email…"
              className="h-9 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 pl-8 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none sm:w-72"
            />
          </div>
          <div className="flex gap-1">
            {(['All', 'Administrator', 'Staff', 'Guest'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  roleFilter === r ? 'bg-sky-500/15 text-sky-300' : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<Users size={22} />} title="No users match" description="Adjust the search or filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border-soft)] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Credentials</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-soft)]">
                {filtered.map((u) => (
                  <tr key={u.id} className="cursor-pointer hover:bg-slate-800/30" onClick={() => setViewing(u)}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-200">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.id} · {u.email}</p>
                    </td>
                    <td className="px-5 py-3"><Badge tone={u.role === 'Administrator' ? 'accent' : u.role === 'Staff' ? 'neutral' : 'warning'}>{u.role}</Badge></td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {u.permissions.pin && <Badge tone="neutral">PIN</Badge>}
                        {u.permissions.rfid && <Badge tone="neutral">RFID</Badge>}
                        {u.permissions.biometric && <Badge tone="neutral">BIO</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3"><Badge tone={u.status === 'active' ? 'success' : 'neutral'} dot>{u.status}</Badge></td>
                    <td className="px-5 py-3 text-xs text-slate-400">{formatDate(u.registeredAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showCreate && <UserFormModal mode="create" onClose={() => setShowCreate(false)} onSubmit={handleCreate} />}
      {editing && <UserFormModal mode="edit" initial={editing} onClose={() => setEditing(null)} onSubmit={(d) => handleUpdate(editing.id, d)} />}
      {viewing && <UserDrawer user={viewing} onClose={() => setViewing(null)} onEdit={() => { setEditing(viewing); setViewing(null); }} />}
    </div>
  );
}