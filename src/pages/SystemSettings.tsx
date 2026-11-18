import { useState } from 'react';
import { Settings } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useDoorStore } from '../store/useDoorStore';
import { useUserStore } from '../store/useUserStore';

export function SystemSettings() {
  const doorConfig = useDoorStore((s) => s.config);
  const setDoorConfig = useDoorStore((s) => s.setConfig);
  const authConfig = useUserStore((s) => s.config);
  const setAuthConfig = useUserStore((s) => s.setConfig);
  const [relock, setRelock] = useState(doorConfig.autoRelockSeconds);
  const [maxFails, setMaxFails] = useState(authConfig.maxFailedAttempts);
  const [lockout, setLockout] = useState(authConfig.lockoutSeconds);
  const [pinLen, setPinLen] = useState(authConfig.pinLength);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setDoorConfig({ autoRelockSeconds: Math.min(600, Math.max(3, Math.floor(relock))) });
    setAuthConfig({ maxFailedAttempts: Math.min(10, Math.max(1, Math.floor(maxFails))), lockoutSeconds: Math.min(600, Math.max(5, Math.floor(lockout))), pinLength: Math.min(8, Math.max(4, Math.floor(pinLen))) });
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Configure simulator parameters. These persist to localStorage." icon={<Settings size={18} />} />
      <Card>
        <CardHeader title="Door Configuration" subtitle="Applies to the running simulator" />
        <CardBody className="space-y-4">
          <label className="block"><span className="text-sm font-medium text-slate-300">Auto-relock window (seconds)</span><p className="mt-0.5 text-xs text-slate-500">Between 3 and 600.</p><input type="number" min={3} max={600} value={relock} onChange={(e) => setRelock(Number(e.target.value))} className="mt-2 w-32 rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Authentication Configuration" subtitle="Enforced by the authentication engine" />
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block"><span className="text-sm font-medium text-slate-300">Max failed attempts</span><input type="number" min={1} max={10} value={maxFails} onChange={(e) => setMaxFails(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
            <label className="block"><span className="text-sm font-medium text-slate-300">Lockout duration (s)</span><input type="number" min={5} max={600} value={lockout} onChange={(e) => setLockout(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
            <label className="block"><span className="text-sm font-medium text-slate-300">PIN length</span><input type="number" min={4} max={8} value={pinLen} onChange={(e) => setPinLen(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none" /></label>
          </div>
          <div className="flex items-center gap-2"><Button size="sm" onClick={save}>Save all settings</Button>{saved && <span className="text-xs text-emerald-400">Saved.</span>}</div>
        </CardBody>
      </Card>
    </div>
  );
}
