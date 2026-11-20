# SMARTLOCK — Smart Lock Simulator

## Overview
A browser-based, enterprise-grade **Smart Lock Simulator** that demonstrates how modern electronic access control systems operate — from interactive door state machines and multi-method authentication to role-based access control, security analytics, and an isolated security testing lab.

Built as a full-stack **frontend engineering showcase** to demonstrate proficiency in React, TypeScript, state management, cybersecurity concepts, and professional UI/UX design.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS v4 |
| State Management | Zustand (with persist middleware) |
| Charts & Visualization | Recharts 2 |
| Icons | Lucide React |
| Routing | React Router v6 |
| Testing | Vitest + React Testing Library (25 automated tests) |
| Documentation | Markdown (5 professional docs) |

---

## Key Features Delivered

### 1. Interactive Smart Door Engine
- Six-state machine: `LOCKED`, `UNLOCKED`, `LOCKING`, `UNLOCKING`, `JAMMED`, `EMERGENCY_LOCKDOWN`
- Animated SVG door with open/close transitions
- Configurable auto-relock countdown
- Manual controls, force-relock, jam simulation, emergency lockdown
- Persistent state across page navigation and reload

### 2. Central Authentication Engine
- **PIN authentication** — 6-digit keypad with masked input, failed-attempt tracking, configurable lockout
- **RFID/NFC simulation** — virtual card reader with registered, unregistered, and revoked card paths
- **Biometric simulation** — fingerprint scanner with registered and unregistered profile handling
- Single unified engine enforcing account status, expiry, permissions, and lockout across all three methods

### 3. Role-Based Access Control (RBAC)
- Three roles: Administrator, Staff, Guest
- Nine granular permissions (`manage_users`, `manage_credentials`, `trigger_lockdown`, etc.)
- Enforced **inside store mutations** — not just UI hiding — so bypass via DevTools is blocked at the store level
- Editable permission matrix with real-time effect

### 4. User Management
- Full CRUD with modal forms and side-drawer profile view
- Per-user credential management (reset PIN, revoke RFID, revoke biometric)
- Activate/deactivate accounts
- Automatic guest access expiry via background heartbeat
- Search, filter by role, and inline status toggles

### 5. Security Monitoring Dashboard
- Live stat cards (door state, users, attempts)
- Four Recharts visualizations: hourly access, method distribution, daily activity, failures-by-user
- Alert feed filtered by notification preferences
- Real-time update from the unified audit log

### 6. Audit Trail & Logging
- Every authentication attempt, door transition, and admin action recorded
- Severity classification (info / low / medium / high / critical)
- Searchable, filterable log (method, severity, date range, user)
- CSV export with full event schema

### 7. Security Testing Lab
Eight controlled attack scenarios, each producing a pass/fail report with findings and mitigations:
1. Weak PIN Policy
2. Repeated Failed Authentication
3. Unauthorised RFID Card
4. Inactive User
5. Revoked Credentials
6. Access Control Misconfiguration
7. Emergency Lockdown
8. Tamper Detection

### 8. System Settings
- Door configuration (auto-relock, default state, lockdown behaviour, tamper simulation)
- Authentication configuration (max attempts, lockout duration, PIN length, enabled methods, guest default expiry)
- Notification preferences per event category
- Backup/restore, reset to defaults, and restore demo data with admin confirmation

---

## Security Engineering Highlights

- **Centralised authentication** — no scattered UI checks; every credential validation flows through one engine
- **RBAC enforced at the store layer** — UI hiding is defence-in-depth, not the primary control
- **Versioned persistence** — Zustand stores migrate old data automatically
- **Input validation** — PIN format, length, email regex, duplicate credential checks
- **Fail-safe error handling** — swallowed errors logged to console with fallback defaults
- **Documented limitations** — plaintext PINs, mutable localStorage, and browser-only threat model clearly disclosed in `SECURITY_MODEL.md`

---

## Testing & Quality

- **25 automated tests** across 4 test files using Vitest + React Testing Library
- Unit tests for auth engine (9), door store (5), RBAC engine (6)
- Component integration tests for the Authentication page (5)
- TypeScript in strict mode with zero compile errors
- Zero console errors in production build
- Bundle code-splitting ready via Vite manual chunks

---

## Documentation

Five professional markdown docs delivered with the project:

| File | Purpose |
|---|---|
| `README.md` | Project overview, features, demo credentials, install instructions |
| `SYSTEM_ARCHITECTURE.md` | Layered architecture, stores, auth pipeline diagrams |
| `SECURITY_MODEL.md` | Threat model, limitations, defensive controls |
| `TESTING.md` | Test coverage matrix and manual test steps |
| `USER_GUIDE.md` | Feature walkthrough for end users |
| `GUIDE.md` | Windows installation guide for transfers |

---

## Engineering Challenges Solved

1. **Import cycle prevention** — resolved a circular dependency between settings and door stores using dynamic `import()` in reset flows
2. **Persist hydration timing** — added defensive fallbacks for stores accessed before `localStorage` hydration completes
3. **Async state machine transitions** — used `setTimeout` with status guards to prevent race conditions during lock/unlock cycles
4. **Audit log unification** — consolidated three event types into a single `AuditEvent` schema with severity derivation
5. **Notification filtering** — wired user settings into live alert feed without re-rendering the entire dashboard

---

## What This Project Demonstrates

- **Frontend engineering** — React patterns, hooks, TypeScript generics, state architecture
- **Cybersecurity literacy** — RBAC, lockout policies, credential lifecycle, audit trails
- **IoT domain knowledge** — door state machines, tamper detection, emergency lockdown
- **UI/UX design** — enterprise dashboard aesthetics, dark theme, responsive layouts, accessible components
- **Testing discipline** — unit, integration, and E2E test strategy
- **Documentation quality** — five professional docs, architecture diagrams, security disclosures

---

## Status

- ✅ All 8 development phases complete
- ✅ 25/25 automated tests passing
- ✅ Production build succeeds (721 kB, 200 kB gzipped)
- ✅ Ready for deployment to Netlify / Vercel / GitHub Pages

**Repository:** *(add your GitHub link)*
**Live Demo:** *(add your deploy URL)*
