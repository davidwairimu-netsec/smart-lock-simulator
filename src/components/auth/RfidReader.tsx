import { CreditCard, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '../../lib/cn';

export interface DemoCard { id: string; label: string; hint: string; }

export function RfidReader({ cards, onScan, disabled }: { cards: DemoCard[]; onScan: (cardId: string) => void; disabled?: boolean }) {
  const [scanning, setScanning] = useState<string | null>(null);
  const scan = (cardId: string) => { if (disabled) return; setScanning(cardId); setTimeout(() => { onScan(cardId); setScanning(null); }, 900); };

  return (
    <div className="space-y-4">
      <div className="flex h-24 items-center justify-center rounded-lg border border-[var(--color-border-soft)] bg-slate-900">
        <div className="relative">
          <CreditCard size={40} className={cn('text-sky-400', scanning && 'animate-pulse')} />
          {scanning && <span className="absolute -inset-3 animate-pulse-ring rounded-full" />}
        </div>
      </div>
      <p className="text-center text-xs text-slate-500">Select a card to simulate a tap.</p>
      <ul className="space-y-2">
        {cards.map((c) => (
          <li key={c.id}>
            <button onClick={() => scan(c.id)} disabled={disabled || scanning !== null} className="w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 px-4 py-2.5 text-left transition-colors hover:bg-slate-800 disabled:opacity-50">
              <div className="flex items-center justify-between">
                <div><p className="text-sm font-medium text-slate-100">{c.label}</p><p className="text-xs text-slate-500">{c.hint}</p></div>
                {scanning === c.id && <Loader2 size={16} className="animate-spin text-sky-400" />}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
