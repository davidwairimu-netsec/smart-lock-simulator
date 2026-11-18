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
