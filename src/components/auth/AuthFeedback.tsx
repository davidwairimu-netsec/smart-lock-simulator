import { CheckCircle2, XCircle, Lock, ShieldAlert } from 'lucide-react';
import type { AuthResult } from '../../types';
import { cn } from '../../lib/cn';

const LABEL: Record<AuthResult['outcome'], string> = {
  granted: 'ACCESS GRANTED', denied: 'ACCESS DENIED', invalid_credentials: 'INVALID CREDENTIALS',
  account_disabled: 'ACCOUNT DISABLED', card_revoked: 'CARD REVOKED', locked_out: 'AUTHENTICATION LOCKED',
  expired: 'ACCESS EXPIRED', permission_denied: 'PERMISSION DENIED', unregistered: 'UNREGISTERED CREDENTIAL',
};

export function AuthFeedback({ result }: { result: AuthResult | null }) {
  if (!result) return null;
  const ok = result.outcome === 'granted';
  const Icon = ok ? CheckCircle2 : result.outcome === 'locked_out' ? Lock : result.outcome === 'card_revoked' ? ShieldAlert : XCircle;
  return (
    <div className={cn('flex items-start gap-3 rounded-lg border px-4 py-3', ok ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-red-500/30 bg-red-500/10 text-red-200')}>
      <Icon size={20} className="mt-0.5 shrink-0" />
      <div className="min-w-0"><p className="text-sm font-semibold tracking-wide">{LABEL[result.outcome]}</p><p className="mt-0.5 text-xs opacity-80">{result.message}</p></div>
    </div>
  );
}
