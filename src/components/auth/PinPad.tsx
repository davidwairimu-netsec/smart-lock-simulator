import { useState } from 'react';
import { Delete, X, Check } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';

export function PinPad({ onSubmit, maxLength, disabled }: { onSubmit: (pin: string) => void; maxLength: number; disabled?: boolean }) {
  const [pin, setPin] = useState('');
  const add = (d: string) => { if (disabled) return; if (pin.length >= maxLength) return; setPin((p) => p + d); };
  const del = () => setPin((p) => p.slice(0, -1));
  const clear = () => setPin('');
  const submit = () => { if (pin.length === 0) return; onSubmit(pin); setPin(''); };

  return (
    <div className="space-y-4">
      <div className="flex h-14 items-center justify-center rounded-lg border border-[var(--color-border-soft)] bg-slate-900 font-mono text-2xl tracking-[0.5em] text-slate-100">
        {pin.length === 0 ? <span className="text-sm tracking-normal text-slate-500">Enter PIN</span> : '•'.repeat(pin.length).padEnd(maxLength, ' ')}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => add(d)} disabled={disabled} className="h-12 rounded-lg bg-slate-800 text-lg font-medium text-slate-100 ring-1 ring-inset ring-slate-700 transition-colors hover:bg-slate-700 disabled:opacity-50">{d}</button>
        ))}
        <button onClick={clear} disabled={disabled} className="h-12 rounded-lg bg-slate-800 text-xs font-medium text-slate-300 ring-1 ring-inset ring-slate-700 hover:bg-slate-700 disabled:opacity-50">Clear</button>
        <button onClick={() => add('0')} disabled={disabled} className="h-12 rounded-lg bg-slate-800 text-lg font-medium text-slate-100 ring-1 ring-inset ring-slate-700 hover:bg-slate-700 disabled:opacity-50">0</button>
        <button onClick={del} disabled={disabled} className="flex h-12 items-center justify-center rounded-lg bg-slate-800 ring-1 ring-inset ring-slate-700 hover:bg-slate-700 disabled:opacity-50"><Delete size={18} className="text-slate-300" /></button>
      </div>
      <div className="flex gap-2">
        <button onClick={submit} disabled={disabled || pin.length === 0} className={cn('flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-600 h-11 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50')}><Check size={16} /> Authenticate</button>
        <Button variant="ghost" size="md" onClick={clear} disabled={disabled}><X size={16} /></Button>
      </div>
    </div>
  );
}
