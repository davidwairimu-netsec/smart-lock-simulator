#!/usr/bin/env bash
set -euo pipefail
echo "Writing Phase 1 files..."

cat > src/main.tsx << 'EOF'
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
EOF

cat > src/index.css << 'EOF'
@import "tailwindcss";

@theme {
  --color-surface-950: #070b14;
  --color-surface-900: #0b1120;
  --color-surface-850: #0f172a;
  --color-surface-800: #131c30;
  --color-surface-700: #1b2740;
  --color-surface-600: #243352;
  --color-border-soft: #1e2a44;
  --color-accent-400: #38bdf8;
  --color-accent-500: #0ea5e9;
  --color-accent-600: #0284c7;
  --color-ok-400: #34d399;
  --color-warn-400: #fbbf24;
  --color-danger-400: #f87171;
  --font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}

:root { color-scheme: dark; }
html, body, #root { height: 100%; }
body { margin: 0; background-color: var(--color-surface-950); color: #e2e8f0; font-family: var(--font-sans); -webkit-font-smoothing: antialiased; }
* { scrollbar-width: thin; scrollbar-color: #243352 transparent; }
*::-webkit-scrollbar { width: 8px; height: 8px; }
*::-webkit-scrollbar-thumb { background: #243352; border-radius: 9999px; }
*::-webkit-scrollbar-track { background: transparent; }
@keyframes fade-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
.animate-fade-in { animation: fade-in 0.25s ease-out both; }
@keyframes pulse-ring { 0% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.45); } 70% { box-shadow: 0 0 0 8px rgba(56, 189, 248, 0); } 100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0); } }
.animate-pulse-ring { animation: pulse-ring 2s infinite; }
EOF

cat > src/types/index.ts << 'EOF'
export type UserRole = 'Administrator' | 'Staff' | 'Guest';
export type AccountStatus = 'active' | 'inactive';
export type AuthMethod = 'PIN' | 'RFID' | 'Biometric';
export type AccessResult = 'granted' | 'denied';
export type DoorState = 'locked' | 'unlocked';
export type SystemMode = 'normal' | 'lockdown';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AuthPermission = { pin: boolean; rfid: boolean; biometric: boolean; };
export interface User { id: string; fullName: string; role: UserRole; pin: string; rfidCardId: string; permissions: AuthPermission; status: AccountStatus; registeredAt: string; accessExpiresAt?: string; }
export interface AccessEvent { id: string; timestamp: string; userId: string | null; identityLabel: string; method: AuthMethod; result: AccessResult; reason?: string; doorStateAfter: DoorState; }
export interface SecurityAlert { id: string; timestamp: string; severity: AlertSeverity; title: string; description: string; acknowledged: boolean; }
export interface DoorStatus { state: DoorState; lastChangedAt: string | null; lastChangedBy: string | null; autoRelockSeconds: number; }
export interface DashboardStats { totalUsers: number; activeUsers: number; successfulAttempts: number; failedAttempts: number; totalAttempts: number; activeAlerts: number; }
export interface MethodStat { method: AuthMethod; count: number; }
export interface ActivityPoint { label: string; granted: number; denied: number; }
EOF

cat > src/lib/cn.ts << 'EOF'
export type ClassValue = string | false | null | undefined;
export function cn(...values: ClassValue[]): string { return values.filter(Boolean).join(' '); }
EOF

cat > src/lib/format.ts << 'EOF'
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });
}
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.round(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}
EOF

cat > src/data/mockData.ts << 'EOF'
import type { AccessEvent, ActivityPoint, MethodStat, SecurityAlert, User } from '../types';
export const DEMO_USERS: User[] = [
  { id: 'ADM001', fullName: 'System Administrator', role: 'Administrator', pin: '123456', rfidCardId: 'RFID-ADM-001', permissions: { pin: true, rfid: true, biometric: true }, status: 'active', registeredAt: '2024-01-15T09:00:00.000Z' },
  { id: 'STF001', fullName: 'John Kamau', role: 'Staff', pin: '456789', rfidCardId: 'RFID-STF-001', permissions: { pin: true, rfid: true, biometric: true }, status: 'active', registeredAt: '2024-02-20T08:30:00.000Z' },
  { id: 'GST001', fullName: 'Mary Wanjiku', role: 'Guest', pin: '789012', rfidCardId: 'RFID-GST-001', permissions: { pin: true, rfid: true, biometric: false }, status: 'active', registeredAt: '2024-03-05T10:15:00.000Z', accessExpiresAt: '2025-12-31T23:59:59.000Z' },
];
const now = Date.now();
const iso = (m: number) => new Date(now - m * 60_000).toISOString();
export const DEMO_EVENTS: AccessEvent[] = [
  { id: 'evt-1', timestamp: iso(2), userId: 'ADM001', identityLabel: 'System Administrator', method: 'PIN', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-2', timestamp: iso(14), userId: 'STF001', identityLabel: 'John Kamau', method: 'RFID', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-3', timestamp: iso(23), userId: null, identityLabel: 'Unknown PIN', method: 'PIN', result: 'denied', reason: 'Invalid PIN', doorStateAfter: 'locked' },
  { id: 'evt-4', timestamp: iso(41), userId: 'GST001', identityLabel: 'Mary Wanjiku', method: 'PIN', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-5', timestamp: iso(58), userId: null, identityLabel: 'Unknown card', method: 'RFID', result: 'denied', reason: 'Unregistered card', doorStateAfter: 'locked' },
  { id: 'evt-6', timestamp: iso(72), userId: 'STF001', identityLabel: 'John Kamau', method: 'Biometric', result: 'granted', doorStateAfter: 'unlocked' },
  { id: 'evt-7', timestamp: iso(95), userId: null, identityLabel: 'Unknown PIN', method: 'PIN', result: 'denied', reason: 'Invalid PIN', doorStateAfter: 'locked' },
];
export const DEMO_ALERTS: SecurityAlert[] = [
  { id: 'alt-1', timestamp: iso(23), severity: 'warning', title: 'Repeated failed PIN attempts', description: '2 failed PIN attempts recorded in the last hour.', acknowledged: false },
  { id: 'alt-2', timestamp: iso(58), severity: 'critical', title: 'Unauthorised RFID card', description: 'An unregistered card was presented at the reader.', acknowledged: false },
];
export const DEMO_METHOD_STATS: MethodStat[] = [{ method: 'PIN', count: 4 }, { method: 'RFID', count: 2 }, { method: 'Biometric', count: 1 }];
export const DEMO_ACTIVITY: ActivityPoint[] = [
  { label: '00:00', granted: 1, denied: 0 }, { label: '04:00', granted: 0, denied: 1 }, { label: '08:00', granted: 2, denied: 1 },
  { label: '12:00', granted: 1, denied: 0 }, { label: '16:00', granted: 2, denied: 2 }, { label: '20:00', granted: 1, denied: 1 },
];
EOF

cat > src/components/ui/Card.tsx << 'EOF'
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
interface CardProps { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article'; }
export function Card({ children, className, as = 'div' }: CardProps) {
  const Tag = as;
  return <Tag className={cn('rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-850)]/70 shadow-sm', className)}>{children}</Tag>;
}
export function CardHeader({ title, subtitle, action, icon }: { title: string; subtitle?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border-soft)] px-5 py-4">
      <div className="flex items-start gap-3">
        {icon && <span className="mt-0.5 text-[var(--color-accent-400)]">{icon}</span>}
        <div><h3 className="text-sm font-semibold tracking-wide text-slate-100">{title}</h3>{subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}</div>
      </div>
      {action}
    </div>
  );
}
export function CardBody({ children, className }: { children: ReactNode; className?: string }) { return <div className={cn('px-5 py-4', className)}>{children}</div>; }
EOF

cat > src/components/ui/Badge.tsx << 'EOF'
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
const toneClasses: Record<Tone, string> = {
  neutral: 'bg-slate-700/40 text-slate-300 ring-slate-500/30',
  accent: 'bg-sky-500/15 text-sky-300 ring-sky-400/30',
  success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
  warning: 'bg-amber-500/15 text-amber-300 ring-amber-400/30',
  danger: 'bg-red-500/15 text-red-300 ring-red-400/30',
};
export function Badge({ children, tone = 'neutral', className, dot = false }: { children: ReactNode; tone?: Tone; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', toneClasses[tone], className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', tone === 'success' && 'bg-emerald-400', tone === 'warning' && 'bg-amber-400', tone === 'danger' && 'bg-red-400', tone === 'accent' && 'bg-sky-400', tone === 'neutral' && 'bg-slate-400')} />}
      {children}
    </span>
  );
}
EOF

cat > src/components/ui/StatCard.tsx << 'EOF'
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
const iconTone: Record<Tone, string> = {
  neutral: 'bg-slate-700/40 text-slate-300', accent: 'bg-sky-500/15 text-sky-300', success: 'bg-emerald-500/15 text-emerald-300',
  warning: 'bg-amber-500/15 text-amber-300', danger: 'bg-red-500/15 text-red-300',
};
export function StatCard({ label, value, icon, tone = 'neutral', hint }: { label: string; value: string | number; icon: ReactNode; tone?: Tone; hint?: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-border-soft)] bg-[var(--color-surface-850)]/70 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg', iconTone[tone])}>{icon}</span>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight text-slate-100">{value}</div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
EOF

cat > src/components/ui/EmptyState.tsx << 'EOF'
import type { ReactNode } from 'react';
export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/60 text-slate-400">{icon}</div>
      <div><p className="text-sm font-medium text-slate-200">{title}</p>{description && <p className="mt-1 max-w-sm text-xs text-slate-400">{description}</p>}</div>
      {action}
    </div>
  );
}
EOF

cat > src/components/ui/PageHeader.tsx << 'EOF'
import type { ReactNode } from 'react';
export function PageHeader({ title, description, actions, icon }: { title: string; description?: string; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {icon && <span className="mt-1 flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300">{icon}</span>}
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-100 sm:text-2xl">{title}</h1>{description && <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>}</div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
EOF

cat > src/components/ui/Button.tsx << 'EOF'
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';
const variants: Record<Variant, string> = {
  primary: 'bg-sky-600 text-white hover:bg-sky-500 focus-visible:outline-sky-400',
  secondary: 'bg-slate-700/50 text-slate-200 ring-1 ring-inset ring-slate-600/60 hover:bg-slate-700 focus-visible:outline-slate-400',
  ghost: 'text-slate-300 hover:bg-slate-800/70 focus-visible:outline-slate-500',
  danger: 'bg-red-600 text-white hover:bg-red-500 focus-visible:outline-red-400',
};
const sizes: Record<Size, string> = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm' };
export function Button({ children, variant = 'primary', size = 'md', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; variant?: Variant; size?: Size }) {
  return (
    <button className={cn('inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50', variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}
EOF

cat > src/components/layout/navItems.ts << 'EOF'
import { LayoutDashboard, DoorClosed, Fingerprint, Users, ShieldCheck, Activity, ScrollText, FlaskConical, Settings } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
export interface NavItem { label: string; path: string; icon: LucideIcon; }
export const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', path: '/', icon: LayoutDashboard },
  { label: 'Smart Lock', path: '/smart-lock', icon: DoorClosed },
  { label: 'Authentication', path: '/authentication', icon: Fingerprint },
  { label: 'User Management', path: '/users', icon: Users },
  { label: 'Access Control', path: '/access-control', icon: ShieldCheck },
  { label: 'Security Monitoring', path: '/monitoring', icon: Activity },
  { label: 'Activity Logs', path: '/logs', icon: ScrollText },
  { label: 'Security Testing Lab', path: '/testing', icon: FlaskConical },
  { label: 'System Settings', path: '/settings', icon: Settings },
];
EOF

cat > src/components/layout/Sidebar.tsx << 'EOF'
import { NavLink } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import { NAV_ITEMS } from './navItems';
import { cn } from '../../lib/cn';
export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      <div className={cn('fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')} onClick={onClose} aria-hidden="true" />
      <aside className={cn('fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[var(--color-border-soft)] bg-[var(--color-surface-900)] transition-transform lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex h-16 items-center justify-between border-b border-[var(--color-border-soft)] px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-inset ring-sky-400/30"><ShieldCheck size={20} /></span>
            <div><p className="text-sm font-bold tracking-widest text-slate-100">SMARTLOCK</p><p className="text-[10px] uppercase tracking-wider text-slate-500">Access Control</p></div>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden" aria-label="Close navigation"><X size={18} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <NavLink to={item.path} end={item.path === '/'} onClick={onClose} className={({ isActive }) => cn('group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', isActive ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-400/20' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200')}>
                    <Icon size={18} className="shrink-0" /><span className="truncate">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="border-t border-[var(--color-border-soft)] p-4">
          <div className="rounded-lg bg-slate-800/50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Simulation Environment</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Demo simulator only. Not connected to real hardware.</p>
          </div>
        </div>
      </aside>
    </>
  );
}
EOF

cat > src/components/layout/Topbar.tsx << 'EOF'
import { Menu, Bell, ShieldCheck, Wifi } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../ui/Badge';
import { formatTime } from '../../lib/format';
export function Topbar({ onMenu }: { onMenu: () => void }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--color-border-soft)] bg-[var(--color-surface-900)]/85 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
        <div className="hidden items-center gap-2 sm:flex"><span className="text-sm font-bold tracking-widest text-slate-100">SMARTLOCK</span><Badge tone="accent" dot>Simulator</Badge></div>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-1.5 text-xs text-slate-400 md:flex"><Wifi size={14} className="text-emerald-400" /><span>Online</span></div>
        <div className="flex items-center gap-1.5 text-xs text-slate-400"><ShieldCheck size={14} className="text-sky-400" /><span className="hidden sm:inline">System Secure</span></div>
        <div className="hidden border-l border-[var(--color-border-soft)] pl-4 text-xs tabular-nums text-slate-300 sm:block">{now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: '2-digit' })} · {formatTime(now.toISOString())}</div>
        <button className="relative rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200" aria-label="Notifications"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400" /></button>
        <div className="flex items-center gap-2 border-l border-[var(--color-border-soft)] pl-2 sm:pl-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/15 text-xs font-semibold text-sky-300 ring-1 ring-inset ring-sky-400/30">SA</span>
          <div className="hidden leading-tight sm:block"><p className="text-xs font-semibold text-slate-200">System Admin</p><p className="text-[10px] text-slate-500">Administrator</p></div>
        </div>
      </div>
    </header>
  );
}
EOF

cat > src/components/layout/AppLayout.tsx << 'EOF'
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { window.scrollTo({ top: 0 }); setSidebarOpen(false); }, [location.pathname]);
  return (
    <div className="min-h-screen bg-[var(--color-surface-950)]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setSidebarOpen(true)} />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div key={location.pathname} className="animate-fade-in"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
EOF

cat > src/components/dashboard/ActivityChart.tsx << 'EOF'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import type { ActivityPoint } from '../../types';
export function ActivityChart({ data }: { data: ActivityPoint[] }) {
  return (
    <div className="h-64 w-full px-2 py-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="grantedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" stopOpacity={0.35} /><stop offset="100%" stopColor="#34d399" stopOpacity={0} /></linearGradient>
            <linearGradient id="deniedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f87171" stopOpacity={0.35} /><stop offset="100%" stopColor="#f87171" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2a44" />
          <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
          <YAxis stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
          <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e2a44', borderRadius: 8, fontSize: 12, color: '#e2e8f0' }} />
          <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
          <Area type="monotone" dataKey="granted" name="Granted" stroke="#34d399" fill="url(#grantedFill)" strokeWidth={2} />
          <Area type="monotone" dataKey="denied" name="Denied" stroke="#f87171" fill="url(#deniedFill)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
EOF

cat > src/components/dashboard/MethodChart.tsx << 'EOF'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import type { MethodStat } from '../../types';
const COLORS = ['#38bdf8', '#34d399', '#fbbf24'];
export function MethodChart({ data }: { data: MethodStat[] }) {
  return (
    <div className="h-64 w-full px-2 py-4">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="count" nameKey="method" innerRadius={48} outerRadius={78} paddingAngle={3} stroke="none">
            {data.map((_, i) => (<Cell key={i} fill={COLORS[i % COLORS.length]} />))}
          </Pie>
          <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e2a44', borderRadius: 8, fontSize: 12, color: '#e2e8f0' }} />
          <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
EOF

cat > src/components/dashboard/RecentActivity.tsx << 'EOF'
import { CheckCircle2, XCircle } from 'lucide-react';
import type { AccessEvent } from '../../types';
import { formatDateTime } from '../../lib/format';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
export function RecentActivity({ events }: { events: AccessEvent[] }) {
  if (events.length === 0) return <EmptyState icon={<XCircle size={22} />} title="No recent activity" description="Access attempts will appear here once the simulator records events." />;
  return (
    <ul className="divide-y divide-[var(--color-border-soft)]">
      {events.map((e) => (
        <li key={e.id} className="flex items-center gap-3 px-5 py-3">
          <span className={e.result === 'granted' ? 'text-emerald-400' : 'text-red-400'}>{e.result === 'granted' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-200">{e.identityLabel}</p><p className="text-xs text-slate-500">{e.method} · {formatDateTime(e.timestamp)}</p></div>
          <Badge tone={e.result === 'granted' ? 'success' : 'danger'}>{e.result === 'granted' ? 'Granted' : 'Denied'}</Badge>
        </li>
      ))}
    </ul>
  );
}
EOF

cat > src/pages/Overview.tsx << 'EOF'
import { DoorClosed, DoorOpen, Users, CheckCircle2, XCircle, AlertTriangle, Lock, Unlock } from 'lucide-react';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge } from '../components/ui/Badge';
import { ActivityChart } from '../components/dashboard/ActivityChart';
import { MethodChart } from '../components/dashboard/MethodChart';
import { RecentActivity } from '../components/dashboard/RecentActivity';
import { DEMO_ACTIVITY, DEMO_ALERTS, DEMO_EVENTS, DEMO_METHOD_STATS, DEMO_USERS } from '../data/mockData';
import { formatDateTime } from '../lib/format';
export function Overview() {
  const activeUsers = DEMO_USERS.filter((u) => u.status === 'active').length;
  const successful = DEMO_EVENTS.filter((e) => e.result === 'granted').length;
  const failed = DEMO_EVENTS.filter((e) => e.result === 'denied').length;
  const doorLocked = true;
  return (
    <div className="space-y-6">
      <PageHeader title="Security Overview" description="Live snapshot of your smart lock environment. Placeholder data shown until the access engine is connected." icon={<Lock size={18} />} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Door Status" value={doorLocked ? 'Locked' : 'Unlocked'} icon={doorLocked ? <DoorClosed size={18} /> : <DoorOpen size={18} />} tone={doorLocked ? 'success' : 'warning'} hint="Main entrance" />
        <StatCard label="Registered Users" value={DEMO_USERS.length} icon={<Users size={18} />} tone="accent" hint={`${activeUsers} active`} />
        <StatCard label="Successful Access" value={successful} icon={<CheckCircle2 size={18} />} tone="success" hint="Total granted" />
        <StatCard label="Failed Attempts" value={failed} icon={<XCircle size={18} />} tone="danger" hint="Total denied" />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Access Activity" subtitle="Granted vs denied over time (demo)" icon={<Unlock size={16} />} />
          <CardBody className="p-0"><ActivityChart data={DEMO_ACTIVITY} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Authentication Methods" subtitle="Usage distribution" icon={<Lock size={16} />} />
          <CardBody className="p-0"><MethodChart data={DEMO_METHOD_STATS} /></CardBody>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Recent Access Activity" subtitle="Latest simulated events" />
          <CardBody className="p-0"><RecentActivity events={DEMO_EVENTS.slice(0, 6)} /></CardBody>
        </Card>
        <Card>
          <CardHeader title="Active Security Alerts" subtitle="Requires attention" icon={<AlertTriangle size={16} />} />
          <CardBody className="space-y-3">
            {DEMO_ALERTS.map((a) => (
              <div key={a.id} className="rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 p-3">
                <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-slate-200">{a.title}</p><Badge tone={a.severity === 'critical' ? 'danger' : a.severity === 'warning' ? 'warning' : 'neutral'}>{a.severity}</Badge></div>
                <p className="mt-1 text-xs text-slate-400">{a.description}</p>
                <p className="mt-1.5 text-[11px] text-slate-500">{formatDateTime(a.timestamp)}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
EOF

cat > src/pages/SmartLock.tsx << 'EOF'
import { DoorClosed, Lock, Unlock, Clock, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
export function SmartLock() {
  return (
    <div className="space-y-6">
      <PageHeader title="Smart Lock" description="Interactive door and lock controls. Full interaction engine arrives in Phase 2." icon={<DoorClosed size={18} />} actions={<Badge tone="accent" dot>Locked</Badge>} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Door Preview" subtitle="Visual state placeholder" icon={<Lock size={16} />} />
          <CardBody>
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-[var(--color-border-soft)] bg-slate-900/40">
              <div className="text-center"><DoorClosed size={56} className="mx-auto text-sky-400/70" /><p className="mt-3 text-sm font-medium text-slate-300">Door Locked</p><p className="text-xs text-slate-500">Interactive animation in Phase 2</p></div>
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Lock Controls" subtitle="Status & timing" icon={<Unlock size={16} />} />
          <CardBody className="space-y-4">
            <div className="rounded-lg bg-slate-800/40 p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300"><Clock size={16} className="text-sky-400" /><span>Last changed: —</span></div>
              <div className="mt-2 flex items-center gap-2 text-sm text-slate-300"><ShieldAlert size={16} className="text-amber-400" /><span>Auto-relock: 30s (configurable)</span></div>
            </div>
            <p className="text-xs text-slate-500">Lock/unlock buttons, auto-relock countdown and door animation will be wired to the access engine in the next phase.</p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
EOF

cat > src/pages/Authentication.tsx << 'EOF'
import { Fingerprint, KeyRound, CreditCard } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
const methods = [
  { name: 'PIN Keypad', icon: KeyRound, desc: 'Numeric PIN entry with configurable length.', tone: 'accent' as const },
  { name: 'RFID / NFC', icon: CreditCard, desc: 'Virtual card reader with registered & unregistered cards.', tone: 'success' as const },
  { name: 'Biometric', icon: Fingerprint, desc: 'Simulated fingerprint verification (not real recognition).', tone: 'warning' as const },
];
export function Authentication() {
  return (
    <div className="space-y-6">
      <PageHeader title="Authentication" description="Choose an authentication method. Full validation logic lands in Phase 2." icon={<Fingerprint size={18} />} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {methods.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.name}>
              <CardHeader title={m.name} subtitle="Coming next phase" icon={<Icon size={16} />} />
              <CardBody className="space-y-3">
                <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-[var(--color-border-soft)] bg-slate-900/40"><Icon size={40} className="text-slate-600" /></div>
                <p className="text-xs text-slate-400">{m.desc}</p>
                <Badge tone={m.tone}>Placeholder</Badge>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
EOF

cat > src/pages/UserManagement.tsx << 'EOF'
import { Users, Plus } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DEMO_USERS } from '../data/mockData';
import { formatDate } from '../lib/format';
export function UserManagement() {
  return (
    <div className="space-y-6">
      <PageHeader title="User Management" description="Demo users shown below. CRUD operations arrive in Phase 2." icon={<Users size={18} />} actions={<Button variant="secondary" size="sm" disabled><Plus size={14} /> Add User</Button>} />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--color-border-soft)] text-xs uppercase tracking-wider text-slate-500">
              <tr><th className="px-5 py-3 font-medium">User</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">PIN</th><th className="px-5 py-3 font-medium">RFID</th><th className="px-5 py-3 font-medium">Status</th><th className="px-5 py-3 font-medium">Registered</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-soft)]">
              {DEMO_USERS.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/30">
                  <td className="px-5 py-3"><p className="font-medium text-slate-200">{u.fullName}</p><p className="text-xs text-slate-500">{u.id}</p></td>
                  <td className="px-5 py-3"><Badge tone={u.role === 'Administrator' ? 'accent' : u.role === 'Staff' ? 'neutral' : 'warning'}>{u.role}</Badge></td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-400">{u.pin}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-400">{u.rfidCardId}</td>
                  <td className="px-5 py-3"><Badge tone={u.status === 'active' ? 'success' : 'neutral'} dot>{u.status}</Badge></td>
                  <td className="px-5 py-3 text-xs text-slate-400">{formatDate(u.registeredAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
EOF

cat > src/pages/AccessControl.tsx << 'EOF'
import { ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
const matrix = [
  { role: 'Administrator', access: 'Full access', detail: 'All authentication methods, all hours.' },
  { role: 'Staff', access: 'Configurable', detail: 'Permissions assigned per user.' },
  { role: 'Guest', access: 'Restricted', detail: 'Time-bound, limited methods.' },
];
export function AccessControl() {
  return (
    <div className="space-y-6">
      <PageHeader title="Access Control" description="Role-based access control (RBAC) policy overview." icon={<ShieldCheck size={18} />} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {matrix.map((r) => (<Card key={r.role}><CardHeader title={r.role} subtitle={r.access} /><CardBody><p className="text-xs text-slate-400">{r.detail}</p></CardBody></Card>))}
      </div>
      <Card>
        <CardHeader title="Policy Matrix" subtitle="Enforced by the access engine in Phase 2" />
        <CardBody><div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-[var(--color-border-soft)] bg-slate-900/40 text-xs text-slate-500">Editable permission matrix coming next phase</div></CardBody>
      </Card>
    </div>
  );
}
EOF

cat > src/pages/SecurityMonitoring.tsx << 'EOF'
import { Activity, AlertTriangle } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { DEMO_ALERTS } from '../data/mockData';
import { formatDateTime } from '../lib/format';
export function SecurityMonitoring() {
  return (
    <div className="space-y-6">
      <PageHeader title="Security Monitoring" description="Real-time alerts and security event feed." icon={<Activity size={18} />} />
      <Card>
        <CardHeader title="Alert Feed" subtitle="Live security alerts" icon={<AlertTriangle size={16} />} />
        <CardBody className="space-y-3">
          {DEMO_ALERTS.map((a) => (
            <div key={a.id} className="rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 p-3">
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-slate-200">{a.title}</p><Badge tone={a.severity === 'critical' ? 'danger' : 'warning'}>{a.severity}</Badge></div>
              <p className="mt-1 text-xs text-slate-400">{a.description}</p>
              <p className="mt-1.5 text-[11px] text-slate-500">{formatDateTime(a.timestamp)}</p>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
EOF

cat > src/pages/ActivityLogs.tsx << 'EOF'
import { ScrollText } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { DEMO_EVENTS } from '../data/mockData';
import { formatDateTime } from '../lib/format';
export function ActivityLogs() {
  return (
    <div className="space-y-6">
      <PageHeader title="Activity Logs" description="Full audit trail of authentication events. Search & export arrive in Phase 2." icon={<ScrollText size={18} />} />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--color-border-soft)] text-xs uppercase tracking-wider text-slate-500">
              <tr><th className="px-5 py-3 font-medium">Timestamp</th><th className="px-5 py-3 font-medium">Identity</th><th className="px-5 py-3 font-medium">Method</th><th className="px-5 py-3 font-medium">Result</th><th className="px-5 py-3 font-medium">Reason</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-soft)]">
              {DEMO_EVENTS.map((e) => (
                <tr key={e.id} className="hover:bg-slate-800/30">
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-400">{formatDateTime(e.timestamp)}</td>
                  <td className="px-5 py-3 text-slate-200">{e.identityLabel}</td>
                  <td className="px-5 py-3"><Badge tone="accent">{e.method}</Badge></td>
                  <td className="px-5 py-3"><Badge tone={e.result === 'granted' ? 'success' : 'danger'}>{e.result}</Badge></td>
                  <td className="px-5 py-3 text-xs text-slate-400">{e.reason ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
EOF

cat > src/pages/SecurityTestingLab.tsx << 'EOF'
import { FlaskConical } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
const scenarios = [
  'Multiple incorrect PIN attempts', 'Unauthorised RFID card access', 'Inactive user attempting access',
  'Revoked access credentials', 'Expired guest credentials', 'Authentication lockout',
  'Door left unlocked beyond duration', 'Simulated tamper detection', 'Emergency lockdown mode',
];
export function SecurityTestingLab() {
  return (
    <div className="space-y-6">
      <PageHeader title="Security Testing Lab" description="Trigger controlled security scenarios. Scenario engine arrives in a later phase." icon={<FlaskConical size={18} />} />
      <Card>
        <CardHeader title="Scenario Catalogue" subtitle="Controlled simulation only" />
        <CardBody>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {scenarios.map((s) => (
              <li key={s} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border-soft)] bg-slate-800/40 px-3 py-2.5"><span className="text-sm text-slate-300">{s}</span><Badge tone="neutral">Pending</Badge></li>
            ))}
          </ul>
        </CardBody>
      </Card>
    </div>
  );
}
EOF

cat > src/pages/SystemSettings.tsx << 'EOF'
import { Settings } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardBody } from '../components/ui/Card';
const settings = [
  { label: 'PIN Length', value: '6 digits' },
  { label: 'Auto-relock Delay', value: '30 seconds' },
  { label: 'Max Failed Attempts', value: '3' },
  { label: 'Lockout Duration', value: '60 seconds' },
  { label: 'Theme', value: 'Dark (Enterprise)' },
];
export function SystemSettings() {
  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Configurable simulator parameters. Editable controls arrive in Phase 2." icon={<Settings size={18} />} />
      <Card>
        <CardHeader title="Configuration" subtitle="Current placeholder values" />
        <CardBody>
          <dl className="divide-y divide-[var(--color-border-soft)]">
            {settings.map((s) => (
              <div key={s.label} className="flex items-center justify-between py-3"><dt className="text-sm text-slate-400">{s.label}</dt><dd className="text-sm font-medium text-slate-200">{s.value}</dd></div>
            ))}
          </dl>
        </CardBody>
      </Card>
    </div>
  );
}
EOF

cat > src/App.tsx << 'EOF'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { Overview } from './pages/Overview';
import { SmartLock } from './pages/SmartLock';
import { Authentication } from './pages/Authentication';
import { UserManagement } from './pages/UserManagement';
import { AccessControl } from './pages/AccessControl';
import { SecurityMonitoring } from './pages/SecurityMonitoring';
import { ActivityLogs } from './pages/ActivityLogs';
import { SecurityTestingLab } from './pages/SecurityTestingLab';
import { SystemSettings } from './pages/SystemSettings';
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Overview />} />
          <Route path="smart-lock" element={<SmartLock />} />
          <Route path="authentication" element={<Authentication />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="access-control" element={<AccessControl />} />
          <Route path="monitoring" element={<SecurityMonitoring />} />
          <Route path="logs" element={<ActivityLogs />} />
          <Route path="testing" element={<SecurityTestingLab />} />
          <Route path="settings" element={<SystemSettings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
EOF

echo "✅ All 29 Phase 1 files written successfully."
echo ""
echo "Tree:"
find src -type f | sort
