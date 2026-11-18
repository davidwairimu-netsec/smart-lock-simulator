#!/usr/bin/env bash
set -euo pipefail
echo "Writing Phase 4 missing files..."

mkdir -p src/lib src/store src/components/users src/components/ui

# ---------- src/lib/rbac.ts ----------
cat > src/lib/rbac.ts << 'EOF'
import type { RbacAction, UserRole } from '../types';

export const RBAC: Record<UserRole, Record<RbacAction, boolean>> = {
  Administrator: {
    view_dashboard: true,
    view_logs: true,
    manage_users: true,
    manage_credentials: true,
    manage_access_policy: true,
    manage_settings: true,
    trigger_lockdown: true,
    unlock_door: true,
    view_own_history: true,
  },
  Staff: {
    view_dashboard: true,
    view_logs: false,
    manage_users: false,
    manage_credentials: false,
    manage_access_policy: false,
    manage_settings: false,
    trigger_lockdown: false,
    unlock_door: true,
    view_own_history: true,
  },
  Guest: {
    view_dashboard: false,
    view_logs: false,
    manage_users: false,
    manage_credentials: false,
    manage_access_policy: false,
    manage_settings: false,
    trigger_lockdown: false,
    unlock_door: true,
    view_own_history: true,
  },
};

export function can(role: UserRole, action: RbacAction): boolean {
  return RBAC[role]?.[action] ?? false;
}

export function assertCan(role: UserRole, action: RbacAction, who = 'actor') {
  if (!can(role, action)) {
    throw new Error(`RBAC: ${who} (${role}) is not allowed to ${action}.`);
  }
}
EOF

# ---------- src/store/useGuestPruner.ts ----------
cat > src/store/useGuestPruner.ts << 'EOF'
import { useEffect } from 'react';
import { useUserStore } from './useUserStore';

export function useGuestPruner() {
  const prune = useUserStore((s) => s.pruneExpiredGuests);
  useEffect(() => {
    prune();
    const id = setInterval(prune, 60_000);
    return () => clearInterval(id);
  }, [prune]);
}
EOF

# ---------- src/components/ui/Field.tsx ----------
cat > src/components/ui/Field.tsx << 'EOF'
import type { InputHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
      {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500',
        props.className,
      )}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        'w-full rounded-lg border border-[var(--color-border-soft)] bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500',
        props.className,
      )}
    />
  );
}
EOF

echo "✅ Phase 4 missing files written."
echo ""
find src/lib src/components/users src/components/ui -type f | sort
