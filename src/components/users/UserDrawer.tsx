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
