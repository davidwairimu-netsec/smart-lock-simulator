import { Fingerprint, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/cn';

export interface DemoFinger { id: string; label: string; hint: string; }

export function FingerprintScanner({ fingers, onScan, disabled }: { fingers: DemoFinger[]; onScan: (fingerId: string) => void; disabled?: boolean }) {
  const [scanning, setScanning] = useState<string | null>(null);
  const scan = (id: string) => { if (disabled) return; setScanning(id); setTimeout(() => { onScan(id); setScanning(null); }, 1200); };

  return (
    <div className="space-y-4">
      <div className="flex h-32 items-center justify-center rounded-lg border border-[var(--color-border-soft)] bg-slate-900">
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-sky-500/30">
          <Fingerprint size={56} className={cn('text-sky-400 transition-colors', scanning && 'text-sky-300')} />
          {scanning && <span className="absolute inset-0 animate-pulse-ring rounded-full" />}
        </div>
      </div>
      <p className="text-center text-xs text-slate-500">Simulated biometric — not real fingerprint recognition.</p>
      <ul className="space-y-2">
        {fingers.map((f) => (
          <li key={f.id}>
            <button onClick={() => scan(f.id)} disabled={disabled || scanning !== null} className="w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 px-4 py-2.5 text-left transition-colors hover:bg-slate-800 disabled:opacity-50">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-slate-100">{f.label}</p><p className="text-xs text-slate-500">{f.hint}</p></div>
                {scanning === f.id && <Loader2 size={16} className="animate-spin text-sky-400" />}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
