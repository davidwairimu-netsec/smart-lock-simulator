#!/usr/bin/env bash
set -euo pipefail
mkdir -p src/components/users
echo "Writing Phase 4 users components..."

# ---------- src/components/users/UserFormModal.tsx ----------
cat > src/components/users/UserFormModal.tsx << 'EOF'
import { useEffect, useState } from 'react';
import type { User, UserRole } from '../../types';
import { Button } from '../ui/Button';
import { Field, Select, TextInput } from '../ui/Field';
import { X } from 'lucide-react';

export interface UserDraft {
  fullName: string;
  email: string;
  role: UserRole;
  pin: string;
  rfidCardId: string;
  biometricId: string;
  accessExpiresAt?: string;
  permissions: { pin: boolean; rfid: boolean; biometric: boolean };
}

export function UserFormModal({
  mode, initial, onClose, onSubmit,
}: {
  mode: 'create' | 'edit';
  initial?: User;
  onClose: () => void;
  onSubmit: (draft: UserDraft) => { ok: boolean; error?: string };
}) {
  const [draft, setDraft] = useState<UserDraft>({
    fullName: initial?.fullName ?? '',
    email: initial?.email ?? '',
    role: initial?.role ?? 'Staff',
    pin: initial?.pin ?? '',
    rfidCardId: initial?.rfidCardId ?? '',
    biometricId: initial?.biometricId ?? '',
    accessExpiresAt: initial?.accessExpiresAt ?? '',
    permissions: initial?.permissions ?? { pin: true, rfid: true, biometric: true },
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (draft.role !== 'Guest') setDraft((d) => ({ ...d, accessExpiresAt: '' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.role]);

  const submit = () => {
    setError(null);
    if (draft.fullName.trim().length < 2) return setError('Full name is required.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(draft.email)) return setError('Valid email required.');
    if (draft.pin && !/^\d{4,8}$/.test(draft.pin)) return setError('PIN must be 4–8 digits.');
    const res = onSubmit({ ...draft, accessExpiresAt: draft.accessExpiresAt || undefined });
    if (!res.ok) return setError(res.error ?? 'Failed.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-900)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-100">{mode === 'create' ? 'Register New User' : 'Edit User'}</h3>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"><X size={18} /></button>
        </div>
        <div className="space-y-4 px-5 py-4">
          <Field label="Full name"><TextInput value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} /></Field>
          <Field label="Email"><TextInput value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></Field>
          <Field label="Role">
            <Select value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as UserRole })}>
              <option value="Administrator">Administrator</option>
              <option value="Staff">Staff</option>
              <option value="Guest">Guest</option>
            </Select>
          </Field>
          <Field label="PIN" hint="4–8 digits"><TextInput value={draft.pin} onChange={(e) => setDraft({ ...draft, pin: e.target.value })} /></Field>
          <Field label="RFID card ID"><TextInput value={draft.rfidCardId} onChange={(e) => setDraft({ ...draft, rfidCardId: e.target.value })} /></Field>
          <Field label="Biometric ID" hint="Any string — simulated"><TextInput value={draft.biometricId} onChange={(e) => setDraft({ ...draft, biometricId: e.target.value })} /></Field>
          {draft.role === 'Guest' && (
            <Field label="Access expires" hint="Leave empty for no expiry">
              <TextInput type="datetime-local" value={draft.accessExpiresAt ?? ''} onChange={(e) => setDraft({ ...draft, accessExpiresAt: e.target.value })} />
            </Field>
          )}
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Permissions</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['pin', 'rfid', 'biometric'] as const).map((m) => (
                <label key={m} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300">
                  <input type="checkbox" checked={draft.permissions[m]} onChange={(e) => setDraft({ ...draft, permissions: { ...draft.permissions, [m]: e.target.checked } })} className="h-3.5 w-3.5 accent-sky-500" />
                  {m.toUpperCase()}
                </label>
              ))}
            </div>
          </div>
          {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">{error}</div>}
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--color-border-soft)] px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>{mode === 'create' ? 'Create user' : 'Save changes'}</Button>
        </div>
      </div>
    </div>
  );
}
EOF

# ---------- src/components/users/UserDrawer.tsx ----------
cat > src/components/users/UserDrawer.tsx << 'EOF'
import { useState } from 'react';
import type { User } from '../../types';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { TextInput } from '../ui/Field';
import { formatDate, formatDateTime } from '../../lib/format';
import { KeyRound, CreditCard, Fingerprint, Trash2, Pencil, ShieldOff, X } from 'lucide-react';
import { useUserStore } from '../../store/useUserStore';

export function UserDrawer({ user, onClose, onEdit }: { user: User; onClose: () => void; onEdit: () => void }) {
  const resetPin = useUserStore((s) => s.resetPin);
  const resetRfid = useUserStore((s) => s.resetRfid);
  const revokeCard = useUserStore((s) => s.revokeCard);
  const revokeBiometric = useUserStore((s) => s.revokeBiometric);
  const toggleStatus = useUserStore((s) => s.toggleStatus);
  const togglePermission = useUserStore((s) => s.togglePermission);
  const deleteUser = useUserStore((s) => s.deleteUser);
  const can = useUserStore((s) => s.can);

  const [newPin, setNewPin] = useState('');
  const [newRfid, setNewRfid] = useState('');
  const [error, setError] = useState<string | null>(null);

  const act = (fn: () => void) => { setError(null); try { fn(); } catch (e: any) { setError(e.message); } };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="h-full w-full max-w-md overflow-y-auto border-l border-[var(--color-border-soft)] bg-[var(--color-surface-900)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[var(--color-border-soft)] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">{user.fullName}</h3>
            <p className="text-xs text-slate-500">{user.id} · {user.role}</p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"><X size={18} /></button>
        </div>

        <div className="space-y-5 px-5 py-5 text-sm">
          {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">{error}</div>}
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-slate-500">Email</p>
            <p className="text-slate-200">{user.email || '—'}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={user.status === 'active' ? 'success' : 'neutral'} dot>{user.status}</Badge>
            <Badge tone="accent">{user.role}</Badge>
            {user.accessExpiresAt && <Badge tone="warning">expires {formatDate(user.accessExpiresAt)}</Badge>}
          </div>
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-slate-500">Registered</p>
            <p className="text-slate-300">{formatDateTime(user.registeredAt)}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border-soft)] p-3">
            <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400"><ShieldOff size={14} /> Permissions</p>
            <div className="space-y-1.5">
              {(['pin', 'rfid', 'biometric'] as const).map((m) => (
                <label key={m} className="flex items-center justify-between">
                  <span className="text-xs text-slate-300">{m.toUpperCase()}</span>
                  <input type="checkbox" checked={user.permissions[m]} onChange={() => act(() => togglePermission(user.id, m))} className="h-4 w-4 accent-sky-500" />
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400"><KeyRound size={14} /> PIN</p>
            <p className="text-slate-300 font-mono">{user.pin ? '•'.repeat(user.pin.length) : '—'}</p>
            <div className="flex gap-2">
              <TextInput placeholder="New PIN (4–8 digits)" value={newPin} onChange={(e) => setNewPin(e.target.value)} />
              <Button size="sm" onClick={() => { if (!/^\d{4,8}$/.test(newPin)) return setError('PIN must be 4–8 digits'); act(() => { resetPin(user.id, newPin); setNewPin(''); }); }}>Reset</Button>
            </div>
          </div>
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400"><CreditCard size={14} /> RFID</p>
            <p className="text-slate-300 font-mono">{user.rfidCardId || '— (revoked)'}</p>
            <div className="flex gap-2">
              <TextInput placeholder="New card ID" value={newRfid} onChange={(e) => setNewRfid(e.target.value)} />
              <Button size="sm" onClick={() => act(() => { resetRfid(user.id, newRfid); setNewRfid(''); })}>Assign</Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => act(() => revokeCard(user.id))}>Revoke card</Button>
          </div>
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400"><Fingerprint size={14} /> Biometric ID</p>
            <p className="text-slate-300 font-mono">{user.biometricId || '— (revoked)'}</p>
            <Button variant="ghost" size="sm" onClick={() => act(() => revokeBiometric(user.id))}>Revoke biometric</Button>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-[var(--color-border-soft)] pt-4">
            <Button variant="secondary" size="sm" onClick={onEdit}><Pencil size={14} /> Edit</Button>
            <Button variant="ghost" size="sm" onClick={() => act(() => toggleStatus(user.id))}>{user.status === 'active' ? 'Deactivate' : 'Activate'}</Button>
            <Button variant="danger" size="sm" disabled={!can('manage_users')} onClick={() => { if (confirm(`Delete ${user.fullName}?`)) act(() => { deleteUser(user.id); onClose(); }); }}>
              <Trash2 size={14} /> Delete
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
EOF

echo "✅ Users components written."
find src/components/users -type f | sort
