import { useMemo, useRef, useState } from 'react';
import { Settings, DoorClosed, Shield, Bell, Database, Info, Download, Upload, RotateCcw, AlertTriangle, CheckCircle2, FileJson } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useSettingsStore, APP_VERSION } from '../store/useSettingsStore';
import { useUserStore } from '../store/useUserStore';
import { useDoorStore } from '../store/useDoorStore';
import { formatDateTime } from '../lib/format';

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-sky-500' : 'bg-slate-700'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  );
}
function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div><p className="text-sm font-medium text-slate-200">{label}</p>{hint && <p className="text-xs text-slate-500">{hint}</p>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
function NumberInput({ value, onChange, min, max }: { value: number; onChange: (v: number) => void; min: number; max: number }) {
  return <input type="number" value={value} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} className="w-24 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-1.5 text-sm text-slate-100" />;
}

export function SystemSettings() {
  const door = useSettingsStore((s) => s.door);
  const auth = useSettingsStore((s) => s.auth);
  const notifications = useSettingsStore((s) => s.notifications);
  const updateDoor = useSettingsStore((s) => s.updateDoor);
  const updateAuth = useSettingsStore((s) => s.updateAuth);
  const updateNotifs = useSettingsStore((s) => s.updateNotifications);
  const exportSnapshot = useSettingsStore((s) => s.exportSnapshot);
  const exportAllData = useSettingsStore((s) => s.exportAllData);
  const restoreDemo = useSettingsStore((s) => s.restoreDemo);
  const resetAll = useSettingsStore((s) => s.resetAll);
  const users = useUserStore((s) => s.users);
  const events = useUserStore((s) => s.auditEvents);
  const doorStatus = useDoorStore((s) => s.status);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);

  const lastActivity = events[0]?.timestamp ?? null;
  const sysInfo = [
    { label: 'Application version', value: APP_VERSION },
    { label: 'Simulator status', value: 'Running' },
    { label: 'Door status', value: doorStatus },
    { label: 'Registered users', value: users.length },
    { label: 'Active users', value: users.filter((u) => u.status === 'active').length },
    { label: 'Audit events', value: events.length },
    { label: 'Last activity', value: lastActivity ? formatDateTime(lastActivity) : '—' },
  ];

  const download = (data: string, name: string) => {
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Configure simulator behaviour." icon={<Settings size={18} />} />
      {message && <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">{message}</div>}

      <Card>
        <CardHeader title="Door Configuration" icon={<DoorClosed size={16} />} />
        <CardBody className="divide-y divide-[var(--color-border-soft)] py-0">
          <Row label="Auto-relock enabled"><Toggle on={door.autoRelockEnabled} onChange={(v) => updateDoor({ autoRelockEnabled: v })} /></Row>
          <Row label="Auto-relock duration" hint="Seconds (5–300)"><NumberInput value={door.autoRelockSeconds} onChange={(v) => updateDoor({ autoRelockSeconds: v })} min={5} max={300} /></Row>
          <Row label="Default door state">
            <select value={door.defaultState} onChange={(e) => updateDoor({ defaultState: e.target.value as 'LOCKED' | 'UNLOCKED' })} className="rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-1.5 text-sm text-slate-100">
              <option value="LOCKED">Locked</option><option value="UNLOCKED">Unlocked</option>
            </select>
          </Row>
          <Row label="Lockdown behaviour">
            <select value={door.lockdownBehavior} onChange={(e) => updateDoor({ lockdownBehavior: e.target.value as 'block_all' | 'allow_admin_pin' })} className="rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-1.5 text-sm text-slate-100">
              <option value="block_all">Block all</option><option value="allow_admin_pin">Allow Admin PIN</option>
            </select>
          </Row>
          <Row label="Tamper simulation"><Toggle on={door.tamperSimulationEnabled} onChange={(v) => updateDoor({ tamperSimulationEnabled: v })} /></Row>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Authentication Settings" icon={<Shield size={16} />} />
        <CardBody className="divide-y divide-[var(--color-border-soft)] py-0">
          <Row label="Max failed attempts"><NumberInput value={auth.maxFailedAttempts} onChange={(v) => updateAuth({ maxFailedAttempts: v })} min={1} max={10} /></Row>
          <Row label="Lockout duration" hint="Seconds"><NumberInput value={auth.lockoutSeconds} onChange={(v) => updateAuth({ lockoutSeconds: v })} min={5} max={600} /></Row>
          <Row label="PIN length"><NumberInput value={auth.pinLength} onChange={(v) => updateAuth({ pinLength: v })} min={4} max={8} /></Row>
          <Row label="Guest default expiry" hint="Days (0 = never)"><NumberInput value={auth.guestDefaultExpiryDays} onChange={(v) => updateAuth({ guestDefaultExpiryDays: v })} min={0} max={365} /></Row>
          <Row label="PIN method"><Toggle on={auth.enabledMethods.pin} onChange={(v) => updateAuth({ enabledMethods: { ...auth.enabledMethods, pin: v } })} /></Row>
          <Row label="RFID method"><Toggle on={auth.enabledMethods.rfid} onChange={(v) => updateAuth({ enabledMethods: { ...auth.enabledMethods, rfid: v } })} /></Row>
          <Row label="Biometric method"><Toggle on={auth.enabledMethods.biometric} onChange={(v) => updateAuth({ enabledMethods: { ...auth.enabledMethods, biometric: v } })} /></Row>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Notification Settings" icon={<Bell size={16} />} />
        <CardBody className="divide-y divide-[var(--color-border-soft)] py-0">
          <Row label="Failed authentication"><Toggle on={notifications.onFailedAuth} onChange={(v) => updateNotifs({ onFailedAuth: v })} /></Row>
          <Row label="Repeated failed attempts"><Toggle on={notifications.onRepeatedFailures} onChange={(v) => updateNotifs({ onRepeatedFailures: v })} /></Row>
          <Row label="Unauthorised card"><Toggle on={notifications.onUnauthorizedCard} onChange={(v) => updateNotifs({ onUnauthorizedCard: v })} /></Row>
          <Row label="Tamper alerts"><Toggle on={notifications.onTamper} onChange={(v) => updateNotifs({ onTamper: v })} /></Row>
          <Row label="Emergency lockdown"><Toggle on={notifications.onLockdown} onChange={(v) => updateNotifs({ onLockdown: v })} /></Row>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Data Management" icon={<Database size={16} />} />
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button variant="secondary" onClick={() => download(JSON.stringify(exportSnapshot(), null, 2), `smartlock-settings.json`)}><Download size={14} /> Export settings</Button>
            <Button variant="secondary" onClick={() => download(exportAllData(), `smartlock-backup.json`)}><FileJson size={14} /> Export full backup</Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload size={14} /> Restore from backup</Button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={(e) => {
              const f = e.target.files?.[0]; if (!f) return;
              const reader = new FileReader();
              reader.onload = () => { useSettingsStore.getState().importAllData(reader.result as string); };
              reader.readAsText(f);
            }} />
          </div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle size={16} className="mt-0.5 text-amber-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-200">Danger zone</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset settings</Button>
                  <Button size="sm" variant="danger" onClick={() => setConfirmDemo(true)}>Restore demo data</Button>
                </div>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="System Information" icon={<Info size={16} />} />
        <CardBody className="p-0">
          <dl className="divide-y divide-[var(--color-border-soft)]">
            {sysInfo.map((row) => (
              <div key={row.label} className="flex items-center justify-between px-5 py-3">
                <dt className="text-sm text-slate-400">{row.label}</dt>
                <dd className="text-sm font-medium text-slate-200">{row.value}</dd>
              </div>
            ))}
          </dl>
        </CardBody>
      </Card>

      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-900)] p-5">
            <h3 className="text-sm font-semibold text-slate-100">Reset settings?</h3>
            <p className="mt-2 text-xs text-slate-400">Configurations return to defaults. Users and logs are preserved.</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>Cancel</Button>
              <Button size="sm" onClick={() => { resetAll(); setConfirmReset(false); setMessage('Settings reset.'); }}><CheckCircle2 size={14} /> Reset</Button>
            </div>
          </div>
        </div>
      )}
      {confirmDemo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-900)] p-5">
            <h3 className="text-sm font-semibold text-red-200">Restore demo data?</h3>
            <p className="mt-2 text-xs text-slate-400">Wipes everything and reloads the demo environment.</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmDemo(false)}>Cancel</Button>
              <Button variant="danger" size="sm" onClick={() => { restoreDemo(); setConfirmDemo(false); }}>Restore</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
