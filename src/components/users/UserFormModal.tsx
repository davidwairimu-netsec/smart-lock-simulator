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
