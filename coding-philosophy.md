# Clina Engineering Playbook — Coding Philosophy

**Version**: 1.0
**Last Updated**: 2026-04-14
**Status**: Active
**Philosophy**: AWS-Aligned Production Engineering
**Companion**: [Design Playbook](../design-playbook.md) · [Architecture](./ai-receptionist-design.md)

---

## 1. Executive Summary

This playbook is the source of truth for how code is written across the Clina product ecosystem — the admin dashboard, marketing website, backend APIs, voice pipeline, internal tools, infrastructure, and all future services.

The engineering philosophy is **AWS-Aligned Production Engineering**: a system built on typed contracts, layered architecture, explicit resilience, secure defaults, structured observability, and shared primitives. The goal is to produce code that is reliable under load, safe for healthcare-adjacent workloads, observable in production, consistent across surfaces, and generatable by both human engineers and AI coding agents without drift.

### Core Idea in Eight Principles

1. **Shared primitives first, page-specific code second.** Every surface composes from a common component and service library. Duplication is a defect.
2. **Typed boundaries everywhere.** Every function signature, API contract, database query, and event payload has explicit types. No `any`, no magic strings, no unvalidated inputs crossing boundaries.
3. **Thin handlers, explicit logic.** Route handlers and controllers are dispatch points. Business logic lives in named service functions with clear inputs and outputs.
4. **Resilience is designed, not retrofitted.** Timeouts, retries, fallbacks, circuit breakers, and idempotency are architectural decisions made before the first line of code.
5. **Observable by default.** Every request emits a correlation ID, structured logs, traces, and metrics. If it runs in production, it is measurable.
6. **Secure until proven otherwise.** Least privilege, RLS, encrypted secrets, no PHI in logs, no credentials in code. Security is not a phase — it is a property.
7. **Operational clarity over cleverness.** Code that a new engineer can read, debug, and safely modify in an incident at 2 AM beats code that is elegant but opaque.
8. **Infrastructure is code, deployments are repeatable.** Every environment is reproducible from source control. No snowflakes, no manual steps, no "it works on my machine."

---

## 2. What This Engineering Philosophy Optimizes For

### Priorities (in order)

| Priority | Meaning |
|----------|---------|
| **Correctness** | The system does what it claims. Data is accurate. Operations complete or fail cleanly. |
| **Reliability** | The system stays up, degrades gracefully, and recovers without intervention. |
| **Security** | Data is protected, access is controlled, secrets are managed, compliance is achievable. |
| **Observability** | Every production behavior is measurable, traceable, and debuggable. |
| **Maintainability** | Code is readable, reviewable, testable, and changeable without fear. |
| **Consistency** | All surfaces, services, and APIs follow the same patterns. |
| **Performance** | The system is fast enough. Not prematurely optimized, but never accidentally slow. |

### What This Philosophy Is and Is Not

| It is | It is not |
|-------|-----------|
| Reliable — explicit failure handling, retries with policy, idempotent writes | Clever — no hidden side effects, no implicit behaviors, no "magic" |
| Reusable — shared components, centralized clients, common patterns | One-off — no per-page copies of buttons, no scattered fetch calls |
| Observable — structured logs, traces, metrics, correlation IDs on every path | Opaque — no print statements, no swallowed errors, no blind spots |
| Secure by default — RLS, Vault, least privilege, encrypted at rest | Security-later — no "we'll add auth after launch" |
| Typed and structured — Pydantic models, TypeScript interfaces, validated contracts | Ad hoc — no untyped dicts, no `any` escape hatches, no stringly-typed APIs |
| Operationally clear — debuggable at 2 AM by someone who didn't write it | Impressively obscure — no clever metaprogramming, no nested ternaries |
| Resilient by design — timeouts, backoff, fallbacks, circuit breakers | Resilient by accident — no "just retry until it works" |
| Incrementally deliverable — feature flags, safe rollbacks, preview environments | Big-bang — no "deploy everything at once and pray" |

---

## 3. Non-Negotiable Engineering Principles

These are hard rules. Every engineer and AI agent must follow them. Violations require explicit justification in a PR description.

### 3.1 Every remote call has an explicit timeout

No HTTP request, database query, or provider SDK call may use the language/library default timeout. Every call site specifies a timeout in seconds. Default recommendation: **5s for APIs, 10s for LLM calls, 30s for file uploads, 2s for database queries**.

### 3.2 Mutating operations are idempotent

Every write endpoint, webhook handler, event processor, and background job must produce the same result if called twice with the same input. Use idempotency keys, upserts, or conditional writes.

### 3.3 Retries are controlled, never reflexive

Retries are permitted only for transient failures on safe (GET/read) operations. Mutations are never blindly retried. Retries use exponential backoff with jitter. Max 3 attempts. Retry logic lives in one layer only (the API client or the service, never both).

### 3.4 Every request has a correlation ID

All requests — HTTP, WebSocket, voice pipeline, background jobs — carry a `x-request-id` / `correlation_id`. It propagates through every log line, span, and downstream call. If a request doesn't have one, the entry point generates one (UUIDv4).

### 3.5 No secrets in code, config files, or frontend bundles

All secrets live in Supabase Vault or environment variables injected at runtime. No API keys, tokens, passwords, or connection strings in source control. Frontend code never contains secrets — all authenticated calls go through backend APIs.

### 3.6 Business logic does not live in route handlers

Route handlers parse input, call a service function, and format the response. They do not contain business logic, database queries, or provider SDK calls. The service layer is the authority.

### 3.7 All API responses follow a standard shape

Success: `{ "data": T, "meta"?: {...} }`. Error: `{ "error": { "code": string, "message": string, "details"?: {...}, "request_id": string } }`. No raw strings, no naked arrays, no provider error objects leaking to clients.

### 3.8 Types are the contract

Every API endpoint has typed request and response schemas (Pydantic on backend, TypeScript interfaces on frontend). No endpoint ships without a schema. No frontend component fetches data without a typed response interface.

### 3.9 Shared components are used, not reinvented

If a `Button`, `Input`, `Card`, `Modal`, `Badge`, `Alert`, or `Table` exists in the shared component library, you use it. You do not create a page-local version. If the shared component doesn't support your use case, you extend it — you do not duplicate it.

### 3.10 Errors are handled, not swallowed

Every `try/catch` and `.catch()` either (a) recovers with a fallback, (b) transforms and re-raises, or (c) logs with context and surfaces a user-safe message. Empty catch blocks are forbidden. `console.error` alone is not error handling.

### 3.11 Logs are structured JSON

No `print()`, no `console.log("something happened")`, no f-string log messages without context. Every log line is structured JSON with at minimum: `timestamp`, `level`, `message`, `correlation_id`, `service`. Sensitive data (PII, PHI, tokens) is never logged.

### 3.12 Database access goes through RLS

Every Supabase table has Row Level Security enabled. No table is publicly accessible without a policy. Service-role bypass is permitted only in backend services, never in frontend or edge functions that handle user input directly.

### 3.13 Tests are required for business logic and API contracts

Every service function has unit tests. Every API endpoint has integration tests. Every shared component has a render test. PRs without tests for new logic are incomplete.

### 3.14 Infrastructure is in source control

Kubernetes manifests, Docker configs, GitHub Actions workflows, database migrations, Supabase config, environment variable templates — all versioned. No manual production changes.

### 3.15 No provider lock-in in business logic

Provider SDKs (Deepgram, Cartesia, Telnyx, etc.) are wrapped in adapter interfaces. Business logic calls the adapter, not the SDK directly. Switching providers is a one-adapter change, not a codebase grep.

---

## 4. System-Wide Architecture Philosophy

### 4.1 Layered Architecture

Every service follows a four-layer model. Dependencies flow downward only.

```
┌─────────────────────────────┐
│  Transport Layer            │  Route handlers, WebSocket handlers, CLI commands
│  (thin — parse, dispatch,   │  No business logic. No DB queries.
│   format response)          │
├─────────────────────────────┤
│  Service Layer              │  Business logic, orchestration, validation
│  (the authority)            │  Calls repositories and adapters. Pure functions preferred.
├─────────────────────────────┤
│  Repository Layer           │  Data access, queries, persistence
│  (data in/out)              │  Supabase client calls, SQL, cache reads/writes.
├─────────────────────────────┤
│  Adapter Layer              │  External provider wrappers
│  (isolation boundary)       │  Deepgram, Cartesia, Telnyx, LLM clients, etc.
└─────────────────────────────┘
```

**Rules:**
- Transport never imports from Repository or Adapter directly.
- Service never constructs HTTP responses — it returns domain objects or raises domain errors.
- Repository never calls external providers.
- Adapters never call the database.

### 4.2 Frontend/Backend Boundary

The frontend is a presentation and interaction layer. It does not:
- Contain business logic beyond form validation and UI state
- Call external providers directly (no Deepgram/Cartesia/Telnyx from the browser)
- Store secrets or service credentials
- Perform authorization decisions (it reads auth state, it doesn't enforce it)

The backend is the authority for:
- Data validation and business rules
- Authorization and access control
- Provider orchestration
- Data persistence and consistency
- Audit logging

### 4.3 Service Boundaries

| Service | Responsibility | Owns |
|---------|---------------|------|
| **Dashboard API** | CRUD for clinic config, calls, knowledge base, analytics | `/api/v1/clinics/*`, `/api/v1/calls/*`, `/api/v1/knowledge-base/*` |
| **Voice Pipeline** | Real-time call handling, STT/TTS orchestration, LLM conversation | WebRTC sessions, call state machines, transcript generation |
| **Auth Service** | Authentication, authorization, session management | Supabase Auth, JWT validation, RLS policies |
| **Telephony Gateway** | Inbound/outbound call routing, SIP/PSTN bridging | Telnyx/Twilio integration, number management |
| **Notification Service** | Email, SMS, in-app notifications | Templates, delivery tracking, preferences |

### 4.4 Configuration Management

```
Environment variables → runtime config (12-factor)
Supabase Vault       → secrets (API keys, tokens, credentials)
Database config      → tenant-specific settings (clinic hours, voice prefs)
Code constants       → true constants (HTTP status codes, enum values)
```

**Rules:**
- No hardcoded URLs, ports, or hostnames. All external addresses come from env vars.
- Feature flags live in database config, not code branches.
- Environment-specific behavior is driven by `APP_ENV` (`local`, `staging`, `production`), never by hostname checks.
- Config is validated at startup. Missing required config crashes the process immediately — do not silently default.

### 4.5 Dependency Direction

```
Pages → Shared Components → Design Tokens
Routes → Services → Repositories → Database
Routes → Services → Adapters → External Providers
```

Dependencies point inward/downward. Inner layers never import from outer layers. The domain layer has zero external dependencies.

### 4.6 Shared Libraries vs Service-Local Code

| Shared (`packages/`) | Service-Local |
|----------------------|---------------|
| Design system components | Page-specific layouts |
| API client library | Route definitions |
| Auth utilities | Service implementations |
| Telemetry helpers | Domain models specific to one service |
| Common types/interfaces | Provider adapter implementations |
| Error types | Database migrations |

**Rule:** If two services need the same code, it moves to `packages/`. If only one service uses it, it stays local. Do not pre-extract — extract when the second use case appears.

---

## 5. Frontend Coding Standards

### 5.1 App Structure

Next.js 15 with App Router. All pages use the `app/` directory with route groups for logical separation.

```
app/
  (marketing)/        # Public website pages
    page.tsx           # Landing page
    pricing/page.tsx
    ...
  (dashboard)/        # Authenticated dashboard
    layout.tsx         # Sidebar + auth guard
    page.tsx           # Dashboard home
    calls/page.tsx
    settings/page.tsx
    ...
  (auth)/             # Auth flows
    login/page.tsx
    signup/page.tsx
    ...
  api/                # API routes (BFF pattern, if needed)
  layout.tsx          # Root layout
  globals.css         # Design tokens + base styles
```

### 5.2 Server Components vs Client Components

**Default to Server Components.** Only add `"use client"` when the component needs:
- `useState`, `useReducer`, `useEffect`, `useRef` with DOM interaction
- Browser APIs (speech, geolocation, localStorage)
- Event handlers (`onClick`, `onChange`, `onSubmit`)
- Third-party client-only libraries (Recharts, Framer Motion)

**Rules:**
- Data fetching happens in Server Components whenever possible.
- Client Components receive data as props from Server Component parents.
- Never fetch data inside a `useEffect` if it can be fetched server-side.
- `"use client"` does not mean "this component runs only on the client" — it means "this component hydrates on the client." Understand the difference.

### 5.3 Component Philosophy

Every component falls into one of three categories:

| Category | Location | Examples | Rules |
|----------|----------|----------|-------|
| **Shared primitives** | `components/ui/` | Button, Input, Card, Modal, Badge, Table | Used everywhere. Owned by design system. No business logic. |
| **Domain components** | `components/domain/` | CallCard, KnowledgeEntryRow, ClinicSelector | Compose shared primitives. Contain domain display logic. |
| **Page components** | `app/**/page.tsx` or co-located | Dashboard charts, settings forms | Compose domain + shared components. Contain page-specific layout. |

**When to extract a shared component:**
- You need the same visual element in 2+ places.
- The component maps to a design system primitive (button, input, badge, card, etc.).
- It has no business logic — only presentation and interaction.

**When NOT to create a new component:**
- It's used only once and is fewer than 40 lines.
- It would have more props than lines of JSX.
- Extracting it makes the parent harder to read, not easier.

### 5.4 Design System Usage

All visual styling follows the design playbook tokens defined in `globals.css` via `@theme inline`. Components use semantic token names, never raw hex values.

```tsx
// CORRECT
<div className="bg-surface-card text-text-primary rounded-2xl shadow-resting">

// WRONG
<div className="bg-white text-gray-900 rounded-2xl shadow-md">
```

**Rules:**
- Colors: Always use token names (`accent-blue`, `text-secondary`, `surface-base`).
- Spacing: Use Tailwind's spacing scale consistently. Prefer `p-4`, `p-6`, `p-8` over arbitrary values.
- Radius: Cards use `rounded-2xl`. Buttons/inputs use `rounded-xl`. Pills/badges use `rounded-full`.
- Shadows: Use `shadow-resting` for default, `shadow-raised` for hover/active.
- Typography: Use `text-sm` for body, `text-xs` for labels, `text-lg`/`text-xl` for headings. Font weights: `font-medium` for body emphasis, `font-semibold` for headings.

### 5.5 Form Handling

**Recommended default:** React Hook Form + Zod for validation.

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
});

type FormData = z.infer<typeof schema>;
```

**Rules:**
- Validation schemas live next to the form or in a shared `schemas/` directory.
- Inline validation messages appear below the field, not in alerts/toasts.
- Submit buttons show loading state during submission.
- Forms are disabled during submission to prevent double-submit.
- Success feedback uses toast. Error feedback uses inline messages for field errors, toast for network errors.

### 5.6 State Management

**Recommended defaults:**
- **Server state:** Server Components with `fetch` + React `cache()`, or TanStack Query for client components.
- **URL state:** `useSearchParams` for filters, pagination, tabs that should be shareable/bookmarkable.
- **Local UI state:** `useState` for toggles, modals, form state.
- **Global client state:** React Context for auth state, theme, sidebar collapse. No Redux unless complexity genuinely demands it.

**Rules:**
- Do not reach for global state management as a first instinct. Most state is local or server-derived.
- If state needs to survive navigation, it belongs in the URL or server.
- If state is derived from other state, compute it — do not store it separately.

### 5.7 Loading, Empty, and Error States

Every data-driven page or component must handle all four states:

| State | Implementation |
|-------|---------------|
| **Loading** | Skeleton loader matching the layout shape. No spinner-only screens. |
| **Empty** | Friendly illustration or icon + message + primary action CTA. |
| **Error** | User-safe message + retry button. Log the real error. |
| **Data** | The normal render path. |

**Rules:**
- Loading skeletons use `animate-pulse` with `bg-neutral-200` blocks matching content shape.
- Empty states are never blank white screens. They always explain what's missing and what to do.
- Error boundaries wrap every route segment. Use `error.tsx` in the app directory.
- Network errors show "Something went wrong. Please try again." — never raw error messages, stack traces, or status codes.

### 5.8 Accessibility

**Target: WCAG 2.1 AA.**

- All interactive elements are keyboard accessible.
- All images have `alt` text (decorative images use `alt=""`).
- Color is never the only indicator of state (add icons, text, or patterns).
- Focus states are visible (use `focus:ring-2 focus:ring-accent-blue/30`).
- Form inputs have associated `<label>` elements.
- Modals trap focus and are dismissible with `Escape`.
- Aria attributes are used when semantic HTML is insufficient.
- Color contrast meets AA ratio (4.5:1 for normal text, 3:1 for large text).

### 5.9 Responsive Design

**Breakpoints** (Tailwind defaults):
- `sm`: 640px — mobile → tablet
- `md`: 768px — tablet landscape
- `lg`: 1024px — desktop
- `xl`: 1280px — wide desktop

**Rules:**
- Mobile-first: default styles are mobile, override with `sm:`, `md:`, `lg:`.
- Sidebar collapses to bottom nav or hamburger on `< lg`.
- Tables become card lists on `< md`.
- Grid layouts collapse: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.
- Touch targets are minimum 44x44px on mobile.
- No horizontal scrolling on any viewport.

### 5.10 Naming Conventions

| Item | Convention | Example |
|------|-----------|---------|
| Component files | PascalCase | `CallCard.tsx` |
| Page files | `page.tsx` in route directory | `app/(dashboard)/calls/page.tsx` |
| Hook files | camelCase with `use` prefix | `useCallFilters.ts` |
| Utility files | camelCase | `formatDuration.ts` |
| Type files | camelCase or PascalCase | `types.ts`, `Call.ts` |
| CSS/style files | kebab-case | `globals.css` |
| Constants | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT` |
| Component props | `{ComponentName}Props` | `CallCardProps` |
| Event handlers | `on{Event}` in props, `handle{Event}` in implementation | `onClick` / `handleClick` |

---

## 6. Frontend Folder Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (dashboard)/              # Authenticated dashboard routes
│   │   ├── layout.tsx            # Dashboard shell (sidebar + topbar)
│   │   ├── page.tsx              # Dashboard home
│   │   ├── calls/
│   │   │   └── page.tsx
│   │   ├── test-call/
│   │   │   └── page.tsx
│   │   ├── knowledge-base/
│   │   │   └── page.tsx
│   │   └── settings/
│   │       └── page.tsx
│   ├── (marketing)/              # Public website routes
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── (auth)/                   # Auth routes
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── api/                      # API routes (BFF, webhooks)
│   ├── layout.tsx                # Root layout
│   ├── globals.css               # Design tokens
│   └── not-found.tsx
│
├── components/
│   ├── ui/                       # Shared design system primitives
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── modal.tsx
│   │   ├── badge.tsx
│   │   ├── table.tsx
│   │   ├── toast.tsx
│   │   ├── skeleton.tsx
│   │   ├── empty-state.tsx
│   │   ├── alert.tsx
│   │   └── index.ts              # Barrel export
│   ├── domain/                   # Business-specific composed components
│   │   ├── call-card.tsx
│   │   ├── knowledge-entry-row.tsx
│   │   ├── stat-card.tsx
│   │   └── clinic-selector.tsx
│   ├── layout/                   # Layout primitives
│   │   ├── sidebar.tsx
│   │   ├── topbar.tsx
│   │   ├── page-shell.tsx
│   │   └── section-wrapper.tsx
│   └── providers/                # React context providers
│       ├── auth-provider.tsx
│       └── toast-provider.tsx
│
├── hooks/                        # Custom React hooks
│   ├── use-auth.ts
│   ├── use-debounce.ts
│   ├── use-media-query.ts
│   └── use-toast.ts
│
├── lib/                          # Non-React utilities
│   ├── api/                      # API client layer
│   │   ├── client.ts             # Base HTTP client with interceptors
│   │   ├── calls.ts              # Call-related API functions
│   │   ├── clinics.ts            # Clinic-related API functions
│   │   ├── knowledge-base.ts
│   │   └── types.ts              # Shared API response types
│   ├── auth/                     # Auth utilities
│   │   ├── supabase.ts           # Supabase client init
│   │   ├── session.ts            # Session management
│   │   └── guards.ts             # Route protection utilities
│   ├── telemetry/                # Frontend observability
│   │   ├── logger.ts             # Structured browser logger
│   │   ├── metrics.ts            # Web Vitals + custom metrics
│   │   └── trace.ts              # Request ID propagation
│   ├── utils/                    # Pure utility functions
│   │   ├── format-date.ts
│   │   ├── format-duration.ts
│   │   ├── format-phone.ts
│   │   └── cn.ts                 # Class name merge utility
│   └── constants.ts              # App-wide constants
│
├── types/                        # Shared TypeScript types
│   ├── call.ts
│   ├── clinic.ts
│   ├── knowledge-entry.ts
│   └── api.ts                    # Generic API envelope types
│
├── config/                       # App configuration
│   ├── navigation.ts             # Nav item definitions
│   └── env.ts                    # Typed env var access
│
└── __tests__/                    # Test files (mirror src structure)
    ├── components/
    ├── hooks/
    └── lib/
```

### What Belongs Where

| Directory | Contains | Does NOT contain |
|-----------|----------|-----------------|
| `components/ui/` | Design system primitives with no business logic | Domain-specific components, data fetching |
| `components/domain/` | Business-aware composed components | Raw HTML without shared primitives, API calls |
| `components/layout/` | Structural layout components (sidebar, topbar, shells) | Business logic, data fetching |
| `hooks/` | Reusable stateful logic | One-off hooks used in a single component (keep co-located) |
| `lib/api/` | Typed API client functions | Raw `fetch` calls, business logic, UI code |
| `lib/auth/` | Auth client setup and utilities | UI components, page-level logic |
| `lib/telemetry/` | Logging, metrics, tracing setup | Business logic |
| `types/` | Shared TypeScript interfaces and types | Utility functions, constants, components |
| `config/` | Static configuration objects | Secrets, runtime-only config, environment variables |

---

## 7. Shared Component Philosophy

### Core Principle

Pages compose shared primitives. Shared primitives compose design tokens. No page should contain a hand-rolled button, input, card, modal, badge, or table when a shared version exists.

### Component Inventory

Every Clina surface has access to these shared primitives:

| Component | Purpose | Variants |
|-----------|---------|----------|
| `Button` | Primary actions, secondary actions, destructive actions, icon buttons | `primary`, `secondary`, `ghost`, `destructive`, `icon` + `size: sm, md, lg` + `loading` state |
| `Input` | Text entry with label and error state | `text`, `email`, `tel`, `password`, `search` + `error` + `disabled` |
| `TextArea` | Multi-line text entry | `rows` + `error` + `disabled` |
| `Select` | Dropdown selection | `options[]` + `error` + `disabled` |
| `Card` | Content container | `padding: sm, md, lg` + `hoverable` + `onClick` |
| `Badge` | Status indicators, category labels | Color variants: `blue`, `green`, `amber`, `red`, `lavender`, `neutral` |
| `Modal` | Overlay dialogs | `size: sm, md, lg` + `title` + `onClose` |
| `Table` | Data tables with sorting and pagination | `columns[]` + `data[]` + `sortable` + `pagination` |
| `Toast` | Transient feedback messages | `success`, `error`, `warning`, `info` |
| `Alert` | Persistent inline messages | `success`, `error`, `warning`, `info` + `dismissible` |
| `Skeleton` | Loading placeholders | `width`, `height`, `rounded` variants |
| `EmptyState` | Zero-data displays | `icon` + `title` + `description` + `action` |
| `Loader` | Button/inline loading indicators | `size: sm, md` + `color` |
| `StatCard` | Dashboard metric displays | `gradient` option + `trend` indicator |
| `PageShell` | Consistent page wrapper with topbar integration | `title` + `actions` |
| `SectionWrapper` | Consistent section spacing | `title` + `description` |

### Design Rules for Shared Components

**Prop design:**
- Props are explicit and typed. No `style` prop pass-through. No `className` override except via a `className` prop that merges with defaults using `cn()`.
- Boolean props are named positively: `disabled`, `loading`, `hoverable` — not `notClickable`.
- Event handler props use `on{Event}` naming: `onClick`, `onDismiss`, `onSubmit`.
- Children are used for content composition. Render props are used only when children need access to internal state.

**Variant strategy:**
- Variants are implemented via a `variant` prop with a union type, not separate components.
- All visual variants are defined in one place (the component) using Tailwind class maps.
- New variants are added to the shared component, not created as page-local copies.

```tsx
// CORRECT: Variant prop
<Button variant="destructive" size="sm" loading={isDeleting}>
  Delete
</Button>

// WRONG: Separate component
<DestructiveSmallButton loading={isDeleting}>Delete</DestructiveSmallButton>

// WRONG: Page-local styled button
<button className="bg-red-500 text-white rounded-xl px-4 py-2 text-sm">Delete</button>
```

**Accessibility expectations:**
- Every interactive component supports keyboard navigation.
- Buttons have `type="button"` by default (not `"submit"`).
- Modals trap focus and handle `Escape`.
- Inputs have `id` and associated `<label>` or `aria-label`.
- Loading states announce to screen readers via `aria-live`.
- Disabled states use `aria-disabled` when the element must remain focusable.

**Composability:**
- Components are composable, not monolithic. A `Card` renders children, it does not have `title`/`subtitle`/`footer` props that recreate the entire card interior.
- Compound components (e.g., `Table` + `Table.Header` + `Table.Row`) are preferred over deeply nested prop objects.

**Anti-patterns:**
- Creating a `CustomButton` in a page directory when `Button` exists.
- Passing 15+ props to a component — break it into composition slots instead.
- Using `children` for everything — some components need explicit named props for structure.
- Building a "god component" that handles every possible variation via props.

---

## 8. Frontend Networking and API Layer

### 8.1 Centralized API Client

All API calls go through a single client in `lib/api/client.ts`. No component or page makes raw `fetch` calls.

```typescript
// lib/api/client.ts
import { getSession } from "@/lib/auth/session";
import { generateRequestId } from "@/lib/telemetry/trace";
import { logger } from "@/lib/telemetry/logger";

interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    request_id: string;
  };
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL;
const DEFAULT_TIMEOUT_MS = 5_000;

export async function apiClient<T>(
  path: string,
  options: RequestInit & { timeout?: number } = {}
): Promise<T> {
  const requestId = generateRequestId();
  const session = await getSession();
  const controller = new AbortController();
  const timeout = options.timeout ?? DEFAULT_TIMEOUT_MS;

  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "x-request-id": requestId,
        ...(session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {}),
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        error: {
          code: "UNKNOWN",
          message: "An unexpected error occurred",
          request_id: requestId,
        },
      }));
      logger.error("API request failed", {
        path,
        status: response.status,
        request_id: requestId,
        error_code: error.error.code,
      });
      throw new ApiRequestError(error.error, response.status);
    }

    const result: ApiResponse<T> = await response.json();
    return result.data;
  } catch (err) {
    if (err instanceof ApiRequestError) throw err;
    if ((err as Error).name === "AbortError") {
      logger.error("API request timed out", { path, timeout, request_id: requestId });
      throw new ApiTimeoutError(path, timeout, requestId);
    }
    logger.error("API request network error", { path, request_id: requestId, error: String(err) });
    throw new ApiNetworkError(path, requestId);
  } finally {
    clearTimeout(timer);
  }
}
```

### 8.2 Domain API Functions

Each domain has a typed module:

```typescript
// lib/api/calls.ts
import { apiClient } from "./client";
import type { Call, CallListParams, PaginatedResponse } from "@/types";

export const callsApi = {
  list: (params: CallListParams) =>
    apiClient<PaginatedResponse<Call>>(`/v1/calls?${new URLSearchParams(params as any)}`),

  get: (id: string) =>
    apiClient<Call>(`/v1/calls/${id}`),

  update: (id: string, data: Partial<Call>) =>
    apiClient<Call>(`/v1/calls/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};
```

### 8.3 Rules

| Rule | Detail |
|------|--------|
| **One client** | All requests go through `apiClient`. No raw `fetch` in components. |
| **Typed contracts** | Every API function has typed input and output. |
| **Auth injection** | The client attaches the JWT automatically. Components never handle tokens. |
| **Correlation ID** | Every request gets a `x-request-id`. It's logged and returned in errors. |
| **Explicit timeouts** | Every request has a timeout. Default 5s. Override per-call for slow endpoints. |
| **No blind retries on mutations** | `POST`, `PUT`, `PATCH`, `DELETE` are never automatically retried. |
| **Safe read retries** | `GET` requests may be retried once on transient failure (5xx, network error). |
| **Normalized errors** | All errors are `ApiRequestError`, `ApiTimeoutError`, or `ApiNetworkError`. |
| **Cache strategy** | Server Components use Next.js `fetch` with `revalidate`. Client Components use TanStack Query with `staleTime`. |
| **No GraphQL** | Recommended default: REST. GraphQL only if query flexibility genuinely outweighs simplicity. |

---

## 9. Frontend Error Handling Philosophy

### Error Taxonomy

| Error Type | User Message | UI Treatment | Logging |
|------------|-------------|--------------|---------|
| **Validation** | Specific field errors ("Name is required") | Inline below field, red text | Not logged (expected) |
| **Network failure** | "Unable to connect. Please check your internet and try again." | Toast or inline with retry button | Warn level |
| **Timeout** | "Request timed out. Please try again." | Toast with retry | Warn level |
| **Server error (5xx)** | "Something went wrong. Please try again." | Toast with retry | Error level with request ID |
| **Auth error (401)** | Redirect to login | Redirect | Info level |
| **Permission error (403)** | "You don't have permission to perform this action." | Toast or inline | Warn level |
| **Not found (404)** | "The requested resource was not found." | Full-page not-found state | Not logged (expected) |
| **Rate limit (429)** | "Too many requests. Please wait a moment." | Toast, disable button briefly | Warn level |

### Rules

- **Never show raw error messages, status codes, stack traces, or technical details to users.** The user sees a human-readable message. The developer sees structured logs.
- **Every catch block does something.** Log + user message minimum. No empty catches.
- **Error boundaries at every route segment.** Use Next.js `error.tsx` files. The boundary shows a user-safe message and a retry button.
- **Toast vs inline vs page-level:**
  - Toast: transient network errors, mutation success/failure.
  - Inline: form validation, permission errors on specific actions.
  - Page-level: full-page failures, not-found, unrecoverable errors.
- **Recoverable errors offer retry.** If the operation can be retried, show a button.
- **Unrecoverable errors offer escape.** "Go back to dashboard" or "Contact support."
- **Auth errors redirect, don't toast.** A 401 means the session expired — redirect to login with a `returnTo` parameter.

### Error Boundary Pattern

```tsx
// app/(dashboard)/calls/error.tsx
"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

export default function CallsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <EmptyState
      icon={AlertCircle}
      title="Failed to load calls"
      description="Something went wrong while loading your call history. Please try again."
      action={
        <Button onClick={reset} variant="primary">
          Try again
        </Button>
      }
    />
  );
}
```

---

## 10. Frontend Performance and Delivery Standards

### 10.1 CDN and Caching Strategy

| Asset Type | Cache Control | CDN Behavior |
|------------|--------------|--------------|
| Static assets (JS, CSS, images with hash) | `public, max-age=31536000, immutable` | Cache forever. Filename hash busts cache. |
| HTML pages | `public, max-age=0, s-maxage=60, stale-while-revalidate=300` | CDN caches 60s, serves stale up to 5min while revalidating. |
| API responses | `private, no-store` (mutations) or `private, max-age=30` (reads) | Not CDN-cached. Browser cache for reads. |
| Images (user uploads) | `public, max-age=3600` | CDN caches 1 hour. |

### 10.2 Performance Rules

| Rule | Standard |
|------|----------|
| **Largest Contentful Paint (LCP)** | < 2.5s on 4G |
| **First Input Delay (FID)** | < 100ms |
| **Cumulative Layout Shift (CLS)** | < 0.1 |
| **Time to First Byte (TTFB)** | < 600ms |
| **JS bundle (per route)** | < 200KB gzipped |
| **Total page weight** | < 1MB on initial load |
| **Third-party scripts** | Maximum 2 external scripts. All loaded `async` or `defer`. |

### 10.3 Implementation Rules

- **Images:** Use `next/image` for all images. Specify `width`, `height`, and `sizes`. Use `priority` for above-the-fold hero images only. Format: WebP with AVIF fallback.
- **Code splitting:** Dynamic `import()` for heavy components (charts, editors, modals). Load modals and drawers lazily.
- **Fonts:** Use `next/font` for self-hosted fonts. No external font CDN requests. Subset to latin if applicable. Use `display: swap`.
- **SSR/ISR/Static decisions:**
  - Marketing pages: Static (`generateStaticParams`) with ISR (revalidate every 3600s).
  - Dashboard pages: Server-rendered per request (auth-gated, user-specific data).
  - Settings/config pages: Server-rendered, no ISR.
- **No layout thrash.** All dynamic content areas have explicit `min-height` or skeleton placeholders to prevent CLS.
- **Prefetching:** Next.js Link prefetches by default. Do not disable. For heavy pages, use `prefetch={false}` to avoid unnecessary data loading.
- **Web Vitals monitoring:** Report Core Web Vitals via `next/web-vitals` to telemetry pipeline. Alert on p75 regressions.

---

## 11. Backend Coding Standards

### 11.1 Controller/Handler Design

Route handlers are thin dispatch points. They:
1. Parse and validate the request (via Pydantic model)
2. Extract auth context (via dependency injection)
3. Call a service function
4. Format and return the response

```python
# api/routes/calls.py
from fastapi import APIRouter, Depends, Query
from src.api.dependencies import get_current_clinic, get_call_service
from src.schemas.calls import CallListParams, CallResponse, PaginatedCallResponse
from src.services.call_service import CallService
from src.domain.clinic import Clinic

router = APIRouter(prefix="/v1/calls", tags=["calls"])

@router.get("", response_model=PaginatedCallResponse)
async def list_calls(
    params: CallListParams = Depends(),
    clinic: Clinic = Depends(get_current_clinic),
    service: CallService = Depends(get_call_service),
) -> PaginatedCallResponse:
    return await service.list_calls(clinic_id=clinic.id, params=params)
```

**Rules:**
- No business logic in route handlers.
- No database queries in route handlers.
- No provider SDK calls in route handlers.
- No `try/except` in route handlers — use FastAPI exception handlers at the app level.
- Route handlers return Pydantic response models, never raw dicts.

### 11.2 Service Layer

Services contain all business logic. They orchestrate repositories and adapters.

```python
# services/call_service.py
from src.domain.call import Call
from src.repositories.call_repository import CallRepository
from src.schemas.calls import CallListParams, PaginatedCallResponse

class CallService:
    def __init__(self, call_repo: CallRepository):
        self._call_repo = call_repo

    async def list_calls(
        self, clinic_id: str, params: CallListParams
    ) -> PaginatedCallResponse:
        calls, total = await self._call_repo.list_by_clinic(
            clinic_id=clinic_id,
            offset=params.offset,
            limit=params.limit,
            status_filter=params.status,
        )
        return PaginatedCallResponse(
            data=[CallResponse.from_domain(c) for c in calls],
            meta={"total": total, "offset": params.offset, "limit": params.limit},
        )
```

**Rules:**
- Services are classes instantiated via dependency injection.
- Services never import `fastapi` — they are framework-agnostic.
- Services raise domain exceptions, not HTTP exceptions.
- Services are the only layer that enforces business rules (e.g., "clinics can only have 5 providers").
- Services are the unit-test target for business logic.

### 11.3 Repository Layer

Repositories handle all data persistence. They accept and return domain objects.

```python
# repositories/call_repository.py
from supabase import AsyncClient
from src.domain.call import Call

class CallRepository:
    def __init__(self, db: AsyncClient):
        self._db = db

    async def list_by_clinic(
        self, clinic_id: str, offset: int, limit: int, status_filter: str | None = None
    ) -> tuple[list[Call], int]:
        query = self._db.table("calls").select("*", count="exact").eq("clinic_id", clinic_id)
        if status_filter:
            query = query.eq("outcome", status_filter)
        query = query.order("started_at", desc=True).range(offset, offset + limit - 1)
        result = await query.execute()
        calls = [Call.from_row(row) for row in result.data]
        return calls, result.count
```

**Rules:**
- Repositories only do data access — no business logic, no validation.
- Repositories accept and return domain objects, not raw dicts or Pydantic schemas.
- One repository per aggregate root (e.g., `CallRepository`, `ClinicRepository`).
- Complex joins are fine in repositories. But if a query spans multiple aggregates, consider whether the service should orchestrate two repository calls instead.

### 11.4 Adapter/Provider Layer

Adapters wrap external provider SDKs behind a stable interface.

```python
# adapters/stt/base.py
from abc import ABC, abstractmethod
from src.domain.transcript import TranscriptSegment

class STTAdapter(ABC):
    @abstractmethod
    async def transcribe_stream(self, audio_stream) -> AsyncIterator[TranscriptSegment]:
        ...

# adapters/stt/deepgram.py
from src.adapters.stt.base import STTAdapter

class DeepgramSTTAdapter(STTAdapter):
    def __init__(self, api_key: str, timeout: float = 10.0):
        self._api_key = api_key
        self._timeout = timeout

    async def transcribe_stream(self, audio_stream) -> AsyncIterator[TranscriptSegment]:
        # Deepgram-specific implementation
        ...
```

**Rules:**
- Every external provider has an abstract base class defining the interface.
- Business logic calls the interface, never the concrete implementation.
- Provider credentials are injected, never imported from config at module level.
- Provider-specific error types are caught and re-raised as domain errors within the adapter.
- Timeouts are set at the adapter level.

### 11.5 Pydantic Models and Schemas

Three categories of models, kept separate:

| Category | Location | Purpose |
|----------|----------|---------|
| **Request schemas** | `schemas/` | Validate API input. Pydantic `BaseModel` with validators. |
| **Response schemas** | `schemas/` | Shape API output. Pydantic `BaseModel` with `from_domain()` classmethod. |
| **Domain models** | `domain/` | Internal business objects. Dataclasses or Pydantic models. No FastAPI/HTTP concepts. |

**Rules:**
- Request schemas validate at the API boundary. Service functions receive validated data.
- Response schemas format domain objects for the wire. They are the only place `json_schema_extra` or `Field(alias=...)` appear.
- Domain models are the internal truth. They do not know about HTTP, JSON, or API versioning.
- Never pass raw dicts between layers. Always use typed models.

### 11.6 Dependency Injection

Use FastAPI's `Depends()` system for all cross-cutting concerns:

```python
# api/dependencies.py
from fastapi import Depends, Request
from supabase import AsyncClient
from src.core.config import Settings, get_settings
from src.services.call_service import CallService
from src.repositories.call_repository import CallRepository

async def get_db(request: Request) -> AsyncClient:
    return request.app.state.supabase

async def get_call_service(db: AsyncClient = Depends(get_db)) -> CallService:
    return CallService(call_repo=CallRepository(db))

async def get_current_clinic(request: Request, db: AsyncClient = Depends(get_db)):
    # Extract clinic from JWT claims
    ...
```

**Rules:**
- Services are constructed in dependency functions, not imported as singletons.
- Database clients, auth context, and config come from `Depends()`, never from module-level imports.
- This makes every service fully testable with mock dependencies.

### 11.7 Async Usage

**Default: async everywhere.** FastAPI handlers, service methods, repository methods, and adapter calls are all `async def`.

**Exceptions:**
- CPU-bound work (data transformation, PDF generation) runs in a thread pool via `asyncio.to_thread()`.
- Synchronous third-party libraries that can't be made async are wrapped with `asyncio.to_thread()`.

**Rules:**
- Never use `time.sleep()` in async code. Use `asyncio.sleep()`.
- Never call blocking I/O (file reads, subprocess) without `asyncio.to_thread()`.
- Use `asyncio.gather()` for concurrent independent operations (e.g., fetch call + fetch clinic in parallel).
- Set explicit timeouts on `asyncio.wait_for()` for any operation that could hang.

### 11.8 Configuration and Settings

```python
# core/config.py
from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    app_env: str = "local"
    app_name: str = "clina-api"
    api_port: int = 8000

    supabase_url: str
    supabase_service_key: str

    deepgram_api_key: str
    cartesia_api_key: str
    telnyx_api_key: str

    anthropic_api_key: str
    openai_api_key: str  # fallback

    log_level: str = "INFO"

    # Timeouts (seconds)
    default_api_timeout: float = 5.0
    llm_timeout: float = 15.0
    stt_timeout: float = 10.0
    tts_timeout: float = 10.0
    db_query_timeout: float = 2.0

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

@lru_cache
def get_settings() -> Settings:
    return Settings()
```

**Rules:**
- All settings come from environment variables via Pydantic Settings.
- Settings are validated at startup. Missing required values crash immediately.
- No default values for secrets. If a secret is missing, the app does not start.
- Timeouts have explicit defaults and are overridable via env vars.
- Settings are accessed via `Depends(get_settings)`, not by importing the singleton.

### 11.9 Naming Conventions

| Item | Convention | Example |
|------|-----------|---------|
| Modules | snake_case | `call_service.py` |
| Classes | PascalCase | `CallService` |
| Functions/methods | snake_case | `list_calls()` |
| Constants | UPPER_SNAKE_CASE | `MAX_RETRIES` |
| Private methods | leading underscore | `_validate_schedule()` |
| Route paths | kebab-case | `/v1/knowledge-base` |
| Database tables | snake_case plural | `calls`, `knowledge_base_entries` |
| Database columns | snake_case | `clinic_id`, `started_at` |
| Pydantic schemas | PascalCase + suffix | `CallResponse`, `CallCreateRequest` |
| Domain models | PascalCase | `Call`, `Clinic`, `KnowledgeEntry` |

---

## 12. Backend Folder Structure

```
backend/
├── src/
│   ├── api/
│   │   ├── __init__.py
│   │   ├── app.py                  # FastAPI app factory
│   │   ├── middleware.py           # CORS, request ID, logging middleware
│   │   ├── exception_handlers.py   # Global exception → HTTP response mapping
│   │   ├── dependencies.py         # Shared Depends() functions
│   │   └── routes/
│   │       ├── __init__.py
│   │       ├── calls.py
│   │       ├── clinics.py
│   │       ├── knowledge_base.py
│   │       ├── auth.py
│   │       └── health.py
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py               # Settings (Pydantic Settings)
│   │   ├── errors.py               # Domain exception hierarchy
│   │   ├── logging.py              # Structured logging setup
│   │   └── telemetry.py            # OpenTelemetry initialization
│   │
│   ├── domain/
│   │   ├── __init__.py
│   │   ├── call.py                 # Call domain model
│   │   ├── clinic.py               # Clinic domain model
│   │   ├── knowledge_entry.py      # Knowledge base domain model
│   │   ├── transcript.py           # Transcript/turn domain model
│   │   └── user.py                 # User/member domain model
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── calls.py                # Call request/response schemas
│   │   ├── clinics.py
│   │   ├── knowledge_base.py
│   │   ├── auth.py
│   │   └── common.py               # Pagination, error response, etc.
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── call_service.py
│   │   ├── clinic_service.py
│   │   ├── knowledge_base_service.py
│   │   ├── auth_service.py
│   │   └── notification_service.py
│   │
│   ├── repositories/
│   │   ├── __init__.py
│   │   ├── call_repository.py
│   │   ├── clinic_repository.py
│   │   ├── knowledge_base_repository.py
│   │   └── audit_repository.py
│   │
│   ├── adapters/
│   │   ├── __init__.py
│   │   ├── stt/
│   │   │   ├── base.py             # Abstract STT interface
│   │   │   └── deepgram.py         # Deepgram implementation
│   │   ├── tts/
│   │   │   ├── base.py
│   │   │   └── cartesia.py
│   │   ├── llm/
│   │   │   ├── base.py
│   │   │   ├── anthropic.py        # Claude Sonnet 4.6 (primary)
│   │   │   └── openai.py           # GPT-4o (fallback)
│   │   ├── telephony/
│   │   │   ├── base.py
│   │   │   ├── telnyx.py           # Primary
│   │   │   └── twilio.py           # Fallback
│   │   └── phi_detection/
│   │       ├── base.py
│   │       └── presidio.py
│   │
│   ├── workers/
│   │   ├── __init__.py
│   │   ├── transcript_processor.py # Post-call transcript processing
│   │   └── analytics_aggregator.py # Periodic analytics rollup
│   │
│   ├── voice/
│   │   ├── __init__.py
│   │   ├── pipeline.py             # Pipecat pipeline orchestration
│   │   ├── state_machine.py        # Call state management
│   │   └── handlers.py             # Voice event handlers
│   │
│   ├── telemetry/
│   │   ├── __init__.py
│   │   └── logging.py
│   │
│   └── config.py
│
├── tests/
│   ├── unit/
│   │   ├── services/
│   │   ├── domain/
│   │   └── adapters/
│   ├── integration/
│   │   ├── api/
│   │   └── repositories/
│   ├── conftest.py                 # Shared fixtures
│   └── factories.py               # Test data factories
│
├── migrations/
│   ├── 001_initial_schema.sql
│   ├── 002_add_knowledge_base.sql
│   └── ...
│
├── scripts/
│   ├── seed_dev_data.py
│   └── run_migration.py
│
├── Dockerfile
├── pyproject.toml
└── .env.example
```

### Coupling Rules

| Must NOT depend on | Depends on |
|-------------------|------------|
| `domain/` → anything except stdlib | Nothing external |
| `services/` → `api/`, `fastapi` | `domain/`, `repositories/`, `adapters/` (interfaces only) |
| `repositories/` → `services/`, `api/` | `domain/`, Supabase client |
| `adapters/` → `services/`, `repositories/` | `domain/`, provider SDKs |
| `api/routes/` → `repositories/`, `adapters/` directly | `services/`, `schemas/`, `api/dependencies` |

---

## 13. Error Handling and Exception Model

### 13.1 Domain Exception Hierarchy

```python
# core/errors.py

class AppError(Exception):
    """Base application error. All domain errors inherit from this."""
    def __init__(self, code: str, message: str, details: dict | None = None):
        self.code = code
        self.message = message
        self.details = details or {}
        super().__init__(message)


class NotFoundError(AppError):
    """Resource not found."""
    def __init__(self, resource: str, identifier: str):
        super().__init__(
            code="NOT_FOUND",
            message=f"{resource} not found",
            details={"resource": resource, "identifier": identifier},
        )


class ValidationError(AppError):
    """Business rule validation failure."""
    def __init__(self, message: str, field: str | None = None):
        super().__init__(
            code="VALIDATION_ERROR",
            message=message,
            details={"field": field} if field else {},
        )


class AuthenticationError(AppError):
    """Authentication failed."""
    def __init__(self, message: str = "Authentication required"):
        super().__init__(code="AUTHENTICATION_ERROR", message=message)


class AuthorizationError(AppError):
    """Insufficient permissions."""
    def __init__(self, message: str = "Insufficient permissions"):
        super().__init__(code="AUTHORIZATION_ERROR", message=message)


class ConflictError(AppError):
    """Duplicate or conflicting operation."""
    def __init__(self, message: str, idempotency_key: str | None = None):
        super().__init__(
            code="CONFLICT",
            message=message,
            details={"idempotency_key": idempotency_key} if idempotency_key else {},
        )


class RateLimitError(AppError):
    """Rate limit exceeded."""
    def __init__(self, retry_after: int = 60):
        super().__init__(
            code="RATE_LIMITED",
            message="Too many requests",
            details={"retry_after_seconds": retry_after},
        )


class ProviderError(AppError):
    """External provider failure."""
    def __init__(self, provider: str, message: str, retryable: bool = False):
        super().__init__(
            code="PROVIDER_ERROR",
            message=f"Provider error: {provider}",
            details={"provider": provider, "retryable": retryable, "detail": message},
        )


class TimeoutError(AppError):
    """Operation timed out."""
    def __init__(self, operation: str, timeout_seconds: float):
        super().__init__(
            code="TIMEOUT",
            message=f"Operation timed out: {operation}",
            details={"operation": operation, "timeout_seconds": timeout_seconds},
        )
```

### 13.2 Exception → HTTP Status Mapping

```python
# api/exception_handlers.py
from fastapi import Request
from fastapi.responses import JSONResponse
from src.core.errors import *

EXCEPTION_STATUS_MAP = {
    NotFoundError: 404,
    ValidationError: 422,
    AuthenticationError: 401,
    AuthorizationError: 403,
    ConflictError: 409,
    RateLimitError: 429,
    ProviderError: 502,
    TimeoutError: 504,
}

async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    status = EXCEPTION_STATUS_MAP.get(type(exc), 500)
    request_id = request.state.request_id

    return JSONResponse(
        status_code=status,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message,
                "details": exc.details if status < 500 else {},
                "request_id": request_id,
            }
        },
    )
```

### 13.3 Rules

- **Domain errors are raised in services.** They carry business meaning ("clinic not found"), not HTTP meaning ("404").
- **Provider exceptions are caught in adapters** and re-raised as `ProviderError` with the provider name and retryable flag.
- **Raw provider exceptions never leak to clients.** The adapter catches `DeepgramError`, `TelnyxError`, etc. and wraps them.
- **Internal error details (stack traces, SQL queries, provider responses) are never in the API response.** They go to structured logs.
- **Logging policy by error type:**
  - 4xx (client errors): `WARNING` level. Expected behavior, actionable by client.
  - 5xx (server errors): `ERROR` level. Unexpected, requires investigation.
  - `ProviderError`: `ERROR` level with provider name, operation, and latency.
  - Transient retryable errors: `WARNING` on each retry, `ERROR` after final failure.

---

## 14. Timeout, Retry, Backoff, and Resilience Rules

### 14.1 Timeout Standards

| Operation | Connection Timeout | Request Timeout | Rationale |
|-----------|--------------------|-----------------|-----------|
| Database queries | 2s | 2s | Queries should be fast. Slow queries indicate a problem. |
| Internal API calls | 2s | 5s | Service-to-service should be fast. |
| LLM inference | 5s | 15s | LLM generation is inherently slow. |
| STT streaming | 2s | 30s (session) | Streams are long-lived but should connect fast. |
| TTS synthesis | 2s | 10s | Audio generation varies by length. |
| Telephony API | 2s | 10s | Call setup can be slow. |
| External webhooks | 2s | 5s | Don't let webhook delivery block. |
| File uploads | 5s | 30s | Large files need time. |

**Rules:**
- Every `httpx`, `aiohttp`, `supabase`, or SDK client call specifies an explicit `timeout` parameter.
- Default library timeouts are never used. They are often 30-300s — far too generous.
- Timeout values are defined in `Settings` and injectable, not hardcoded.

### 14.2 Retry Policy

```python
# core/resilience.py
import asyncio
import random
from typing import TypeVar, Callable, Awaitable

T = TypeVar("T")

async def retry_with_backoff(
    fn: Callable[..., Awaitable[T]],
    *args,
    max_retries: int = 3,
    base_delay: float = 0.5,
    max_delay: float = 10.0,
    retryable_exceptions: tuple[type[Exception], ...] = (ProviderError, TimeoutError),
    **kwargs,
) -> T:
    last_exception = None
    for attempt in range(max_retries + 1):
        try:
            return await fn(*args, **kwargs)
        except retryable_exceptions as e:
            last_exception = e
            if attempt == max_retries:
                raise
            delay = min(base_delay * (2 ** attempt) + random.uniform(0, 0.5), max_delay)
            logger.warning(
                "Retrying operation",
                extra={
                    "attempt": attempt + 1,
                    "max_retries": max_retries,
                    "delay_seconds": delay,
                    "error": str(e),
                },
            )
            await asyncio.sleep(delay)
    raise last_exception  # unreachable, but satisfies type checker
```

### 14.3 Retry Rules

| Rule | Detail |
|------|--------|
| **Retry safe reads only** | GET requests, database SELECTs, idempotent provider calls. |
| **Never blind-retry mutations** | POST, PUT, PATCH, DELETE require idempotency keys to be safely retried. |
| **Exponential backoff with jitter** | `delay = min(base * 2^attempt + random(0, 0.5), max_delay)`. |
| **Max 3 retries** | After 3 failures, fail fast and surface the error. |
| **Retry at one layer only** | If the adapter retries, the service does not. If the service retries, the route handler does not. Never stack retries. |
| **No retries for:** | Validation errors, authentication errors, authorization errors, configuration errors, 4xx responses. These are not transient. |
| **SDK built-in retries** | Disable SDK auto-retries for providers and implement retries at the adapter layer for consistency. |
| **Log every retry** | Each retry attempt is logged at `WARNING` with attempt number, delay, and error. |
| **Cancellation** | If the caller cancels (client disconnect, timeout), retry loops must detect and stop. Use `asyncio.current_task().cancelled()` or check abort signals. |

### 14.4 Anti-Patterns

- **Retry without backoff:** Hammers the failing service. Always backoff.
- **Retry without jitter:** Multiple clients retry at the same time, causing thundering herd.
- **Retry auth errors:** A 401/403 won't succeed on retry. The token is invalid.
- **Infinite retries:** Always cap. If it fails 3 times, it's not transient.
- **Retry at every layer:** Service retries 3x, calling an adapter that retries 3x = 9 attempts. Retry at one layer.
- **Silent retries:** No logging means no visibility into degradation.

---

## 15. Idempotency Standards

### 15.1 Why Idempotency

In a distributed system with unreliable networks, clients will retry. Webhooks will fire twice. Users will double-click. Background jobs will re-execute after crashes. Every mutating operation must produce the same result on repeated execution.

### 15.2 Where Idempotency Keys Are Required

| Operation | Idempotency Mechanism |
|-----------|----------------------|
| **Create appointment** | Client-generated `Idempotency-Key` header (UUIDv4). Backend deduplicates. |
| **Process payment** | Payment intent ID as natural idempotency key. |
| **Webhook processing** | Event ID as deduplication key. Process-once table. |
| **Background job execution** | Job ID + attempt number. Check completion before executing. |
| **Form submissions** | Frontend disables button on submit. Backend checks for duplicate within time window. |
| **Call recording upload** | Call ID + recording hash. Skip if already stored. |
| **Knowledge base entry creation** | Client `Idempotency-Key` header. |

### 15.3 Backend Deduplication Strategy

```python
# repositories/idempotency_repository.py

class IdempotencyRepository:
    async def check_and_store(
        self, key: str, result: dict, ttl_hours: int = 24
    ) -> dict | None:
        """
        Returns existing result if key was seen before.
        Stores new result if key is new.
        """
        existing = await self._db.table("idempotency_keys") \
            .select("result") \
            .eq("key", key) \
            .single() \
            .execute()

        if existing.data:
            return existing.data["result"]

        await self._db.table("idempotency_keys").insert({
            "key": key,
            "result": result,
            "expires_at": datetime.utcnow() + timedelta(hours=ttl_hours),
        }).execute()

        return None
```

### 15.4 Frontend Coordination

```tsx
// Frontend: generate idempotency key before mutation
import { v4 as uuidv4 } from "uuid";

async function createAppointment(data: AppointmentData) {
  const idempotencyKey = uuidv4();
  return apiClient<Appointment>("/v1/appointments", {
    method: "POST",
    body: JSON.stringify(data),
    headers: { "Idempotency-Key": idempotencyKey },
  });
}
```

### 15.5 Rules

- Idempotency keys are UUIDv4, generated by the client.
- Keys expire after 24 hours (recommended default).
- The backend stores the key + response on first execution. On duplicate, it returns the stored response.
- Webhook handlers use the event/delivery ID as a natural idempotency key.
- Background jobs check for prior completion before executing.
- `pg_cron` jobs that could overlap use advisory locks or row-level "last_run_at" checks.

### 15.6 Anti-Patterns

- **No idempotency key on create endpoints:** Double-click creates duplicate records.
- **Idempotency key checked after side effects:** Charge the card, *then* check for duplicate. Wrong. Check first.
- **Using request body hash as idempotency key:** Different users could submit identical bodies. Use explicit keys.
- **Never expiring idempotency keys:** Unbounded table growth. Always TTL.

---

## 16. Auth, Security, and Data Protection Standards

### 16.1 Supabase Auth Usage

- **Authentication method:** Supabase Auth with email/password + Google OAuth. MFA required for admin roles.
- **JWT handling:** Supabase issues JWTs. The backend validates them via Supabase's JWT secret. Frontend stores tokens in Supabase's built-in session management (httpOnly cookies in SSR, `localStorage` only when cookies are not available).
- **Session refresh:** Supabase client handles automatic token refresh. Backend rejects expired tokens with 401.
- **Logout:** Invalidate session on both client and server. Clear all stored tokens.

### 16.2 Row Level Security (RLS)

**Every table has RLS enabled.** No exceptions.

```sql
-- Example: calls table
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;

-- Clinic members can only see their clinic's calls
CREATE POLICY "clinic_members_calls" ON calls
  FOR ALL
  USING (
    clinic_id IN (
      SELECT clinic_id FROM clinic_members
      WHERE user_id = auth.uid()
    )
  );
```

**Rules:**
- RLS policies are the last line of defense, not the only line. Services also enforce authorization.
- `service_role` bypass is used only in backend services for admin operations, never in edge functions or frontend.
- Every new table gets an RLS policy before it gets any data.
- RLS policies are tested — write integration tests that verify cross-tenant isolation.

### 16.3 Role Boundaries

| Role | Permissions |
|------|-------------|
| `owner` | Full clinic management, billing, member management, delete clinic |
| `admin` | Clinic settings, knowledge base, call management, member invites |
| `member` | View calls, view dashboard, manage own profile |
| `ai_agent` | Service account for voice pipeline. Read knowledge base, write calls/transcripts. No UI access. |

### 16.4 Secret Management

| Secret Type | Storage | Access Pattern |
|-------------|---------|----------------|
| API keys (Deepgram, Cartesia, etc.) | Supabase Vault | Read at service startup, cached in memory |
| Database credentials | Environment variables (injected by K8s) | Read by Supabase client |
| JWT signing secret | Supabase managed | Validated by Supabase Auth |
| Encryption keys | Supabase Vault | Read per-operation, never cached |
| OAuth client secrets | Supabase Vault | Read by auth service |

**Rules:**
- No secrets in source code, `.env` files committed to git, frontend bundles, or log output.
- `.env.example` contains variable names with placeholder values. `.env` is in `.gitignore`.
- Secrets are rotated on a schedule. Vault supports versioning for rotation.
- Service-to-service auth uses short-lived tokens (JWTs with < 1hr expiry) or API keys rotated monthly.

### 16.5 Input Sanitization and Output Encoding

- All user input is validated via Pydantic schemas before processing.
- HTML output is escaped by React by default (JSX auto-escapes). Never use `dangerouslySetInnerHTML` with user content.
- SQL injection is prevented by using Supabase client (parameterized queries). No raw SQL string concatenation.
- File uploads are validated for type, size, and content. No executable file types accepted.

### 16.6 PHI-Sensitive Coding Rules

Since Clina handles healthcare clinic data:

- **Data minimization:** Collect only what's needed. Don't store patient SSNs, insurance IDs, or full medical records unless explicitly required.
- **PHI detection:** Run Microsoft Presidio on call transcripts before storage to detect and flag/redact PII/PHI.
- **Audit logging:** All data access (read, create, update, delete) is logged in the `audit_log` table with `user_id`, `action`, `resource`, `timestamp`, and `ip_address`.
- **Encryption at rest:** All data is encrypted at rest via Supabase's platform AES-256 encryption.
- **Encryption in transit:** All connections use TLS 1.2+. No plaintext HTTP.
- **No PHI in logs:** Structured logs never contain patient names, phone numbers, dates of birth, or medical information. Use Presidio to scan log output if needed.
- **Data retention:** Call recordings and transcripts have configurable retention periods per clinic. Auto-delete after expiry.
- **Access audit trail:** Every API request that accesses patient-adjacent data is logged with the authenticated user's identity.

---

## 17. Observability Standards

### 17.1 The Three Pillars

| Pillar | Tool | Purpose |
|--------|------|---------|
| **Logs** | Structured JSON → Grafana Loki | What happened, with context. Debug and audit. |
| **Traces** | OpenTelemetry → Grafana Tempo | How a request flowed through the system. Latency. |
| **Metrics** | OpenTelemetry → Grafana/Prometheus | System health, business KPIs, alerts. |

### 17.2 Structured Logging

Every log line is JSON with these fields:

```json
{
  "timestamp": "2026-04-14T12:00:00.000Z",
  "level": "INFO",
  "message": "Call completed",
  "service": "clina-api",
  "correlation_id": "req_abc123",
  "trace_id": "trace_xyz789",
  "clinic_id": "clinic_456",
  "call_id": "call_789",
  "duration_ms": 145,
  "outcome": "resolved"
}
```

**Log levels:**

| Level | When | Examples |
|-------|------|---------|
| `DEBUG` | Detailed diagnostic info. Not enabled in production. | SQL queries, full request bodies, intermediate state |
| `INFO` | Normal operations. Key lifecycle events. | "Call started", "Knowledge base updated", "User logged in" |
| `WARNING` | Unexpected but handled situations. | Retry triggered, rate limit approached, deprecated API used |
| `ERROR` | Failures requiring investigation. | Provider down, unhandled exception, data inconsistency |
| `CRITICAL` | System-threatening failures. | Database unreachable, out of memory, configuration missing |

### 17.3 Request ID Propagation

```
Browser → x-request-id header → API → correlation_id in logs → downstream calls → same ID
```

Every component in the request path logs with the same `correlation_id`. This enables tracing a single request across all services.

```python
# api/middleware.py
from uuid import uuid4
from starlette.middleware.base import BaseHTTPMiddleware

class RequestIDMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        request_id = request.headers.get("x-request-id", str(uuid4()))
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["x-request-id"] = request_id
        return response
```

### 17.4 OpenTelemetry Integration

```python
# core/telemetry.py
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor

def init_telemetry(app, service_name: str):
    provider = TracerProvider()
    provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter()))
    trace.set_tracer_provider(provider)

    FastAPIInstrumentor.instrument_app(app)
    HTTPXClientInstrumentor().instrument()
```

### 17.5 What Every Request Must Emit

| Emission | Required | Example |
|----------|----------|---------|
| Log: request received | Yes | `INFO: Request received, method=GET, path=/v1/calls, correlation_id=req_abc` |
| Log: request completed | Yes | `INFO: Request completed, status=200, duration_ms=45, correlation_id=req_abc` |
| Trace span: full request | Yes | Root span with HTTP method, path, status, duration |
| Trace span: service call | Yes | Child span for each service method invocation |
| Trace span: DB query | Yes | Child span with query type, table, duration |
| Trace span: provider call | Yes | Child span with provider name, operation, duration, status |
| Metric: request count | Yes | Counter: `http_requests_total{method, path, status}` |
| Metric: request duration | Yes | Histogram: `http_request_duration_ms{method, path}` |
| Metric: error count | Yes | Counter: `http_errors_total{method, path, status, error_code}` |

### 17.6 Sensitive Data Redaction

**Never log:**
- Patient names, phone numbers, dates of birth, SSNs
- API keys, tokens, passwords
- Full request/response bodies containing user data
- Credit card numbers or payment details

**Redaction strategy:**
- Log field names and types, not values, for sensitive data.
- Use Presidio's text analyzer in the logging pipeline to catch accidental PII in free-text log messages.
- Trace attributes redact sensitive values: `patient_phone=REDACTED`.

### 17.7 Dashboards and Alerting

**Required dashboards (Grafana):**

| Dashboard | Key Panels |
|-----------|-----------|
| **API Health** | Request rate, error rate, p50/p95/p99 latency, status code distribution |
| **Voice Pipeline** | Active calls, call duration, STT/TTS/LLM latency, provider errors |
| **Business Metrics** | Calls per clinic, resolution rate, escalation rate, peak hours |
| **Infrastructure** | CPU, memory, disk, pod count, restart count |

**Alerting philosophy:**
- Alert on symptoms (error rate > 5%, p99 latency > 2s), not causes.
- Every alert has a runbook link.
- Alerts have severity levels: `critical` (pages immediately), `warning` (Slack notification), `info` (dashboard only).
- No alert fatigue — if an alert fires regularly without action, fix the root cause or remove the alert.

---

## 18. Voice/Real-Time Integration Standards

### 18.1 Provider Adapter Pattern

Every voice/real-time provider is wrapped in an adapter with a common interface:

```
adapters/
├── stt/
│   ├── base.py          # Abstract: transcribe_stream(), get_languages()
│   └── deepgram.py      # Concrete: DeepgramSTTAdapter
├── tts/
│   ├── base.py          # Abstract: synthesize(), get_voices()
│   └── cartesia.py      # Concrete: CartesiaTTSAdapter
├── llm/
│   ├── base.py          # Abstract: generate(), stream_generate()
│   ├── anthropic.py     # Concrete: Claude Sonnet 4.6 (primary)
│   └── openai.py        # Concrete: GPT-4o (fallback)
├── telephony/
│   ├── base.py          # Abstract: answer_call(), transfer_call(), hang_up()
│   ├── telnyx.py        # Primary
│   └── twilio.py        # Fallback
```

### 18.2 Fallback Strategy

```python
# services/llm_orchestrator.py

class LLMOrchestrator:
    def __init__(self, primary: LLMAdapter, fallback: LLMAdapter):
        self._primary = primary
        self._fallback = fallback

    async def generate(self, prompt: str, **kwargs) -> str:
        try:
            return await asyncio.wait_for(
                self._primary.generate(prompt, **kwargs),
                timeout=15.0,
            )
        except (ProviderError, asyncio.TimeoutError) as e:
            logger.warning("Primary LLM failed, falling back", extra={
                "primary": self._primary.provider_name,
                "fallback": self._fallback.provider_name,
                "error": str(e),
            })
            return await asyncio.wait_for(
                self._fallback.generate(prompt, **kwargs),
                timeout=15.0,
            )
```

**Fallback rules:**
- Primary → fallback only. No cascading chains beyond two.
- Fallback is logged at `WARNING` level. Every fallback trigger is a signal to investigate.
- Fallback timeout is independent of primary timeout.
- If both fail, the call gets a graceful degradation message ("I'm having trouble right now, let me transfer you to a team member").

### 18.3 Latency Budget

Total voice round-trip target: **< 1500ms** from user speech end to AI response start.

| Stage | Budget | Provider |
|-------|--------|----------|
| STT (final transcript) | < 300ms | Deepgram Nova-3 |
| LLM (first token) | < 500ms | Claude Sonnet 4.6 |
| TTS (first audio chunk) | < 200ms | Cartesia Sonic |
| Network + pipeline overhead | < 500ms | Pipecat + WebRTC |

**Rules:**
- Measure each stage independently. Log latency per stage per call.
- If any stage exceeds 2x its budget, log at `WARNING`.
- If total round-trip exceeds 3s, log at `ERROR`.
- Use streaming for all stages: streaming STT, streaming LLM generation, streaming TTS.

### 18.4 Voice Pipeline State Machine

```
IDLE → RINGING → CONNECTED → LISTENING → PROCESSING → SPEAKING → LISTENING → ... → ENDED
                                                                                 ↑
                                                                          TRANSFERRING
```

**Rules:**
- State transitions are explicit and logged.
- Invalid state transitions are errors (e.g., SPEAKING → RINGING).
- The state machine is the single source of truth for call state.
- Timeouts exist for every state: RINGING (30s), LISTENING (15s silence → prompt), PROCESSING (20s → timeout response).
- State machine lives in `voice/state_machine.py`, not scattered across event handlers.

### 18.5 Reconnect Strategy

- **WebRTC disconnect:** Attempt reconnect 3x with 1s, 2s, 4s backoff. After 3 failures, end call gracefully.
- **STT stream disconnect:** Reconnect silently. Buffer audio during reconnect. Log gap duration.
- **TTS stream disconnect:** Queue pending speech. Retry synthesis on reconnect.
- **Telephony disconnect:** Respect carrier hangup. Log reason. Do not auto-redial.

### 18.6 Transcript Handling

- **Real-time transcripts** are streamed to the dashboard via Supabase Realtime (Postgres Changes).
- **Final transcripts** are assembled post-call from all STT segments, timestamped, speaker-labeled.
- **PHI scan:** Final transcripts are scanned by Presidio before storage. Detected entities are flagged but not auto-redacted (clinic reviews and decides).
- **Storage:** Transcripts are stored in `conversation_turns` table with `call_id`, `role`, `content`, `started_at`, `duration_ms`.

---

## 19. Supabase Standards

### 19.1 Schema Organization

```sql
-- Naming: snake_case, plural table names
-- Every table has:
--   id          UUID DEFAULT gen_random_uuid() PRIMARY KEY
--   created_at  TIMESTAMPTZ DEFAULT now() NOT NULL
--   updated_at  TIMESTAMPTZ DEFAULT now() NOT NULL

-- Logical groupings via schemas (optional, recommended default: public schema)
-- Tables: clinics, clinic_members, calls, conversation_turns, knowledge_base_entries,
--         audit_log, idempotency_keys, notification_preferences
```

### 19.2 Migration Discipline

- Migrations are numbered sequentially: `001_initial_schema.sql`, `002_add_knowledge_base.sql`.
- Every migration is forward-only. No modifying past migrations.
- Every migration is tested locally before deployment.
- Destructive migrations (DROP COLUMN, DROP TABLE) require a two-phase approach:
  1. Deploy code that no longer uses the column/table.
  2. Deploy migration that removes it.
- Migrations run in CI against a test database before production.

### 19.3 RLS Discipline

- Every table has `ALTER TABLE x ENABLE ROW LEVEL SECURITY;` in its creation migration.
- RLS policies are named descriptively: `clinic_members_can_read_own_calls`.
- Policies use `auth.uid()` to identify the current user.
- Multi-tenant isolation is enforced via `clinic_id` matching.
- Service-role operations (backend-only) bypass RLS explicitly and are audited.

### 19.4 Auth Patterns

```typescript
// Frontend: Supabase client initialization
import { createBrowserClient } from "@supabase/ssr";

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
```

- Use Supabase's `@supabase/ssr` package for Next.js integration.
- Server Components use the server client with cookie-based auth.
- Client Components use the browser client.
- Auth state changes trigger Supabase's built-in session refresh.

### 19.5 Edge Functions

**Use for:**
- Webhook receivers (Telnyx, Stripe, etc.)
- Lightweight transformations that don't need the full FastAPI backend
- Scheduled tasks via `pg_cron` triggers

**Do NOT use for:**
- Complex business logic (use FastAPI services)
- Long-running operations (use background workers)
- Operations requiring heavy dependencies (use containerized services)

**Rules:**
- Edge Functions are TypeScript (Deno).
- They validate input, call the relevant service/database, and return.
- They share types with the frontend via a shared `types/` package.
- Secrets are accessed via `Deno.env.get()`, injected from Supabase Vault.

### 19.6 Realtime Subscriptions

- Used for: live call transcripts, dashboard metric updates, notification badges.
- Subscribe to specific tables and filter by `clinic_id`.
- Unsubscribe on component unmount. Use `useEffect` cleanup.
- Handle reconnection gracefully — Supabase client auto-reconnects.

### 19.7 Typed Database Access

```typescript
// Use Supabase CLI to generate types
// npx supabase gen types typescript --project-id $PROJECT_ID > src/types/database.ts

import { Database } from "@/types/database";
type Call = Database["public"]["Tables"]["calls"]["Row"];
```

**Rule:** Always use generated types for database access. No `any` on Supabase query results.

### 19.8 Anti-Patterns

- **Business logic in RLS policies.** RLS is access control, not business rules. Don't put scheduling validation in a policy.
- **Business logic in Edge Functions AND services.** Pick one authority. Don't split logic across two runtimes.
- **Realtime subscriptions without filters.** Subscribe to `calls` changes for *this clinic*, not all clinics.
- **Manual SQL outside migrations.** All schema changes go through migration files.
- **Using `service_role` key in frontend.** Never. The anon key + RLS is the frontend's access pattern.

---

## 20. API Design Standards

### 20.1 REST Conventions

| Operation | Method | Path | Example |
|-----------|--------|------|---------|
| List | GET | `/v1/{resources}` | `GET /v1/calls` |
| Get | GET | `/v1/{resources}/{id}` | `GET /v1/calls/abc123` |
| Create | POST | `/v1/{resources}` | `POST /v1/calls` |
| Update | PATCH | `/v1/{resources}/{id}` | `PATCH /v1/calls/abc123` |
| Delete | DELETE | `/v1/{resources}/{id}` | `DELETE /v1/calls/abc123` |
| Action | POST | `/v1/{resources}/{id}/{action}` | `POST /v1/calls/abc123/transfer` |

**Rules:**
- Paths are kebab-case, plural nouns: `/v1/knowledge-base-entries`, not `/v1/knowledgeBase`.
- No verbs in paths except for non-CRUD actions: `/transfer`, `/archive`, `/export`.
- Version prefix `v1` on all routes. Bump version for breaking changes.
- All IDs are UUIDs, not sequential integers.

### 20.2 Request Validation

- All request bodies are validated via Pydantic models with explicit field constraints.
- Query parameters for list endpoints are also Pydantic models (`Depends()`).
- Validation errors return 422 with field-level error details.

### 20.3 Response Shapes

```python
# Success (single resource)
{
  "data": { "id": "abc123", "patient_name": "...", ... }
}

# Success (list)
{
  "data": [{ "id": "abc123", ... }, ...],
  "meta": {
    "total": 142,
    "offset": 0,
    "limit": 20,
    "has_more": true
  }
}

# Error
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Call not found",
    "details": { "resource": "call", "identifier": "abc123" },
    "request_id": "req_xyz789"
  }
}
```

**Rules:**
- Every response is wrapped in `{ "data": ... }` or `{ "error": ... }`. Never a naked object or array.
- Pagination uses offset/limit. Cursor-based pagination for high-volume tables (recommended when total > 10k rows).
- `meta` includes `total`, `offset`, `limit`, `has_more`.
- Filtering via query params: `?status=resolved&intent=scheduling`.
- Sorting: `?sort=-started_at` (prefix `-` for descending).
- Date fields are ISO 8601 with timezone: `2026-04-14T12:00:00Z`.

### 20.4 OpenAPI Discipline

- FastAPI auto-generates OpenAPI spec. Keep it accurate.
- Every endpoint has a `summary` and `description` in the decorator.
- Every schema has `json_schema_extra` with an example.
- The OpenAPI spec is exported to `api/openapi.json` in CI and versioned.
- Frontend TypeScript types can be generated from the OpenAPI spec (recommended: `openapi-typescript`).

### 20.5 Backward Compatibility

- Adding fields to responses is non-breaking. Do it freely.
- Removing or renaming response fields is breaking. Requires version bump.
- Adding optional request fields is non-breaking.
- Making a previously optional request field required is breaking.
- Changing a field's type is breaking.
- When breaking changes are needed, introduce a new version (`v2`) and deprecate the old one with a sunset date.

---

## 21. Database and Persistence Standards

### 21.1 Relational Modeling Defaults

```sql
-- Every table template:
CREATE TABLE {table_name} (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    -- domain columns here --
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Trigger for updated_at
CREATE TRIGGER set_updated_at
    BEFORE UPDATE ON {table_name}
    FOR EACH ROW
    EXECUTE FUNCTION moddatetime(updated_at);
```

### 21.2 Audit Fields

Every table has `created_at` and `updated_at`. Tables that track user actions also have `created_by` (FK to `auth.users`).

The `audit_log` table records all significant data changes:

```sql
CREATE TABLE audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    action TEXT NOT NULL,            -- 'create', 'update', 'delete', 'read'
    resource_type TEXT NOT NULL,     -- 'call', 'clinic', 'knowledge_entry'
    resource_id UUID NOT NULL,
    changes JSONB,                   -- { "field": { "old": x, "new": y } }
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
```

### 21.3 Soft Delete

**Recommended default: No soft delete.** Use hard delete with audit logging.

**Exception:** If regulatory requirements mandate data retention (e.g., call records for compliance), use a `deleted_at TIMESTAMPTZ` column and filter in RLS policies:

```sql
CREATE POLICY "hide_deleted" ON calls
    USING (deleted_at IS NULL);
```

### 21.4 Indexing

- Every foreign key column has an index.
- Columns used in `WHERE` clauses (especially `clinic_id`, `status`, `created_at`) have indexes.
- Composite indexes for common query patterns: `(clinic_id, created_at DESC)`.
- No unused indexes. Review with `pg_stat_user_indexes` periodically.
- GIN indexes for JSONB columns used in queries.
- Full-text search uses `tsvector` + GIN index, not `LIKE '%query%'`.

### 21.5 Transaction Boundaries

- Transactions wrap multi-step mutations that must be atomic.
- Read-only queries do not need explicit transactions.
- Transactions are as short as possible — no external API calls inside a transaction.
- Use `SELECT ... FOR UPDATE` for pessimistic locking when needed (e.g., appointment slot booking).

### 21.6 Multi-Tenant Isolation

- Every table with tenant data has a `clinic_id UUID NOT NULL REFERENCES clinics(id)` column.
- RLS policies enforce tenant isolation at the database level.
- Application code also filters by `clinic_id` as defense-in-depth.
- Cross-tenant queries are only permitted in admin/system contexts with explicit audit logging.

### 21.7 Performance Hygiene

- Use `EXPLAIN ANALYZE` on new queries during development.
- Queries returning > 100 rows must use pagination.
- No `SELECT *` in production code. Specify columns.
- Use connection pooling (Supabase provides PgBouncer). Never hold connections during external calls.
- Batch inserts for bulk operations (e.g., importing knowledge base entries).

---

## 22. Testing Philosophy

### 22.1 Test Pyramid

```
          ┌─────┐
          │ E2E │   Few — critical user flows only
         ┌┴─────┴┐
         │  API  │   Moderate — every endpoint
        ┌┴───────┴┐
        │  Integ  │  Moderate — service + DB
       ┌┴─────────┴┐
       │   Unit    │  Many — every service function, domain logic
       └───────────┘
```

### 22.2 What to Test

| Layer | Test Type | What | Example |
|-------|-----------|------|---------|
| **Domain** | Unit | Business rules, calculations, validations | "Provider can't be scheduled on their off day" |
| **Services** | Unit | Business logic with mocked repos/adapters | "List calls filters by status correctly" |
| **Repositories** | Integration | Real database queries | "list_by_clinic returns only the clinic's calls" |
| **API routes** | Integration | Full request → response with test DB | "GET /v1/calls returns 200 with paginated results" |
| **Adapters** | Unit + Contract | Interface compliance, error mapping | "Deepgram adapter maps their error to ProviderError" |
| **Frontend components** | Component | Render, interaction, state changes | "CallCard renders patient name and outcome badge" |
| **Frontend pages** | Integration | Data loading, composition | "Calls page renders table with mock data" |
| **Critical flows** | E2E | Full user journey | "Clinic admin logs in, views calls, opens settings" |

### 22.3 Testing Rules

- **Every PR must include tests** for new business logic, new API endpoints, and new shared components.
- **Repositories are tested against a real database** (Supabase local via Docker). No mocking the database in repository tests.
- **Services are tested with mocked repositories** — mock the data layer, test the business logic.
- **Adapters are tested with mocked HTTP** — mock the provider API, test error mapping and response parsing.
- **Don't over-mock.** If mocking removes the thing you're testing, you're testing the mock. Key rule: mock what's *outside* your boundary, not what's *inside*.
- **Test error paths.** Every service test includes at least one failure scenario.
- **Test idempotency.** Every mutation endpoint test calls the endpoint twice with the same idempotency key and verifies the same result.
- **Test auth/permissions.** Every endpoint test includes a case with no auth (401), wrong clinic (403), and valid auth (200).
- **Test timeouts.** Adapter tests verify that timeout errors are raised correctly.

### 22.4 Test Data Management

- Use factory functions to generate test data: `make_call()`, `make_clinic()`.
- Each test creates its own data. No shared mutable test state.
- Integration tests use database transactions that roll back after each test.
- Fixtures provide clean database, authenticated client, and seeded reference data.

```python
# tests/factories.py
from src.domain.call import Call

def make_call(**overrides) -> Call:
    defaults = {
        "id": uuid4(),
        "clinic_id": uuid4(),
        "patient_name": "Jane Doe",
        "patient_phone": "+15125550100",
        "intent": "scheduling",
        "outcome": "resolved",
        "started_at": datetime.utcnow(),
        "duration_seconds": 120,
    }
    return Call(**{**defaults, **overrides})
```

---

## 23. CI/CD and Release Engineering Standards

### 23.1 Branch Strategy

- **`main`** — production-ready. Every merge to `main` is deployable.
- **Feature branches** — `feat/add-scheduling-rules`, `fix/call-duration-calculation`.
- **No long-lived branches.** Feature branches live < 5 days. If longer, break into smaller PRs.
- **No direct commits to `main`.** All changes go through PRs.

### 23.2 PR Validation Pipeline (GitHub Actions)

```yaml
# .github/workflows/pr-check.yml
name: PR Check
on: [pull_request]
jobs:
  backend:
    runs-on: ubuntu-latest
    services:
      supabase:
        image: supabase/postgres:15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -e ".[dev]"
      - run: ruff check src/ tests/
      - run: ruff format --check src/ tests/
      - run: mypy src/
      - run: pytest tests/ --cov=src --cov-report=xml
      - uses: codecov/codecov-action@v4

  frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npx next lint
      - run: npx vitest run
      - run: npx next build
```

### 23.3 Gates (All Required to Merge)

| Gate | Tool | Failure = block merge |
|------|------|----------------------|
| Lint | ruff (Python), ESLint (TypeScript) | Yes |
| Format | ruff format, Prettier | Yes |
| Type check | mypy (Python), tsc (TypeScript) | Yes |
| Unit tests | pytest, Vitest | Yes |
| Integration tests | pytest (with test DB) | Yes |
| Build | `next build`, Docker build | Yes |
| Coverage | Codecov (no decrease allowed) | Warning (recommended default: not blocking) |

### 23.4 Image Tagging and Deployment

```
git tag v1.2.3 → Docker image clina-api:v1.2.3 → deploy to staging → smoke test → deploy to production
```

- Images are tagged with git SHA for traceability: `clina-api:sha-abc123`.
- Release tags use semver: `v1.2.3`.
- Staging deploys automatically on merge to `main`.
- Production deploys require manual approval in GitHub Actions.

### 23.5 Migration Rollout

1. Migration PR is reviewed separately from application code.
2. Migration runs against staging first. Verify.
3. Migration runs against production before application deployment.
4. If migration fails, rollback migration runs (keep a `down` migration for every `up`).
5. Application code must work with both old and new schema during rollout (forward-compatible).

### 23.6 Rollback Strategy

- Application rollback: deploy previous image tag. Kubernetes rolling update ensures zero-downtime.
- Database rollback: run `down` migration. Test in staging first.
- Feature rollback: disable feature flag in database config. No code deploy needed.
- **Rule:** Every deployment must be rollback-safe. If rolling back would break data integrity, the deployment needs a migration strategy, not a "move fast" attitude.

### 23.7 Post-Deploy Checks

After every production deployment:
1. Health check endpoint returns 200.
2. Smoke test: key API endpoints return expected responses.
3. Monitoring dashboards show no error rate spike.
4. Log output shows expected startup messages with new version.

---

## 24. Infrastructure-as-Code Philosophy

### 24.1 Principles

- **All infrastructure is in source control.** Kubernetes manifests, Dockerfiles, GitHub Actions workflows, Supabase migrations, environment templates.
- **Infrastructure is modular.** Each service has its own deployment manifest. Shared infrastructure (database, monitoring) has its own directory.
- **Changes are reviewable.** Infrastructure PRs get the same review rigor as application PRs.
- **Environments are isolated.** `local`, `staging`, `production` share the same manifests with environment-specific values injected via ConfigMaps/Secrets.

### 24.2 Directory Structure

```
infra/
├── k8s/
│   ├── base/                   # Shared manifests (kustomize base)
│   │   ├── api-deployment.yaml
│   │   ├── api-service.yaml
│   │   ├── voice-deployment.yaml
│   │   └── ...
│   ├── overlays/
│   │   ├── staging/
│   │   │   └── kustomization.yaml
│   │   └── production/
│   │       └── kustomization.yaml
│   └── kustomization.yaml
├── docker/
│   ├── api.Dockerfile
│   ├── voice.Dockerfile
│   └── dashboard.Dockerfile
├── github/
│   └── workflows/
│       ├── pr-check.yml
│       ├── deploy-staging.yml
│       └── deploy-production.yml
└── supabase/
    ├── migrations/
    ├── seed.sql
    └── config.toml
```

### 24.3 Rules

- **No manual changes to production infrastructure.** All changes go through PRs.
- **Secrets are never in manifests.** Use Kubernetes Secrets, Sealed Secrets, or External Secrets Operator.
- **Resource limits are set on every container.** CPU and memory requests/limits in every deployment.
- **Network policies restrict traffic.** Services only accept traffic from expected sources.
- **Drift detection:** Run `kubectl diff` in CI to detect manual changes. Alert on drift.
- **Rollback is always possible:** Keep last 3 deployment revisions. `kubectl rollout undo` is always available.

---

## 25. Code Style and Readability Rules

### 25.1 Python (FastAPI Backend)

| Rule | Standard |
|------|----------|
| **Formatter** | `ruff format` (Black-compatible) |
| **Linter** | `ruff check` with pycodestyle, pyflakes, isort, bugbear |
| **Type checker** | `mypy` with `--strict` |
| **Max function length** | ~30 lines. If longer, extract helper functions. |
| **Max file length** | ~300 lines. If longer, split into modules. |
| **Import order** | stdlib → third-party → local, enforced by ruff/isort |
| **Type annotations** | Required on all function signatures. Return types included. |
| **Docstrings** | Required on public service methods and adapters. Google style. |
| **Variable naming** | Descriptive. `call_duration_seconds`, not `d` or `dur`. |
| **No nested functions deeper than 2 levels.** | Extract to named functions. |
| **Constants** | `UPPER_SNAKE_CASE` at module level. No magic numbers in logic. |
| **Error messages** | Actionable: "Clinic not found for ID {id}" not "Error occurred". |
| **f-strings** | Preferred for string formatting. No `.format()` or `%`. |

### 25.2 TypeScript/React (Frontend)

| Rule | Standard |
|------|----------|
| **Formatter** | Prettier |
| **Linter** | ESLint with Next.js config |
| **Type checker** | `tsc --strict` |
| **Max component length** | ~150 lines including JSX. Extract sub-components or hooks. |
| **Max file length** | ~300 lines. Split large pages into composed components. |
| **Import order** | React/Next → third-party → local components → local utils → types |
| **Type annotations** | All props typed. No `any` except for browser API interop. |
| **Component naming** | PascalCase. File name matches component name. |
| **Event handlers** | `handle{Action}` in implementation: `handleFilterChange`. |
| **No inline styles.** | Tailwind classes only. |
| **No nested ternaries.** | Use early returns, `if/else`, or extracted variables. |
| **Constants** | Named constants for repeated values. No magic strings in JSX. |

### 25.3 What Production-Grade Code Feels Like

Good production code reads like a clear narrative:

```python
# GOOD: Clear, named, explicit
async def resolve_call(self, call_id: str, resolution_notes: str) -> Call:
    call = await self._call_repo.get_by_id(call_id)
    if not call:
        raise NotFoundError("Call", call_id)

    if call.outcome == "resolved":
        return call  # Idempotent — already resolved

    call.resolve(notes=resolution_notes)
    await self._call_repo.update(call)
    await self._audit_repo.log_action("resolve", "call", call.id)
    return call
```

```python
# BAD: Clever, implicit, fragile
async def resolve(self, cid, notes):
    c = await self.db.table("calls").select("*").eq("id", cid).single().execute()
    if c.data and c.data["outcome"] != "resolved":
        await self.db.table("calls").update({"outcome": "resolved", "notes": notes}).eq("id", cid).execute()
    return c.data
```

---

## 26. AI Generation Rules for Future Code

This section governs all AI-generated code (Codex, Claude, GPT, or any future agent). AI agents must treat these rules as hard constraints, not suggestions.

### 26.1 Architectural Boundaries

- **Never put business logic in route handlers.** Call a service function.
- **Never call provider SDKs directly from services.** Go through an adapter.
- **Never query the database from route handlers.** Go through a repository via a service.
- **Never import from an outer layer.** Domain doesn't know about API. Services don't know about FastAPI.

### 26.2 Folder Placement

- New API endpoints → `src/api/routes/{domain}.py`
- New service logic → `src/services/{domain}_service.py`
- New database access → `src/repositories/{domain}_repository.py`
- New provider integration → `src/adapters/{provider_type}/{provider_name}.py`
- New request/response shapes → `src/schemas/{domain}.py`
- New domain objects → `src/domain/{entity}.py`
- New shared UI component → `components/ui/{component}.tsx`
- New domain UI component → `components/domain/{component}.tsx`
- New API client function → `lib/api/{domain}.ts`
- New React hook → `hooks/use-{name}.ts`

### 26.3 Component Reuse

Before creating any UI element, check if a shared component exists:
- Button → `components/ui/button.tsx`
- Input/TextArea/Select → `components/ui/input.tsx`
- Card → `components/ui/card.tsx`
- Badge → `components/ui/badge.tsx`
- Modal → `components/ui/modal.tsx`
- Table → `components/ui/table.tsx`
- Toast → `components/ui/toast.tsx`
- EmptyState → `components/ui/empty-state.tsx`
- Skeleton → `components/ui/skeleton.tsx`

If it exists, use it. If it needs a new variant, extend it. Never create a page-local copy.

### 26.4 Error Handling Requirements

- Every API call must handle errors (network, timeout, auth, server).
- Every service function must raise domain errors, not raw exceptions.
- Every adapter must catch provider errors and wrap them in `ProviderError`.
- Every frontend data fetch must handle loading, error, and empty states.
- No empty `catch` blocks. No `except Exception: pass`.

### 26.5 Retry and Idempotency Requirements

- Add explicit timeouts to every remote call.
- Never retry mutations without an idempotency key.
- Use `retry_with_backoff()` for retryable operations. Max 3 retries.
- POST/PATCH/DELETE endpoints must accept and check `Idempotency-Key` header.

### 26.6 Testing Requirements

- Every new service function → unit test in `tests/unit/services/`.
- Every new API endpoint → integration test in `tests/integration/api/`.
- Every new shared component → render test.
- Test at least one success case and one failure case.

### 26.7 Observability Requirements

- Every new service function must log its entry and exit at `INFO` level with `correlation_id`.
- Every new adapter call must create a trace span with provider name and operation.
- Every new endpoint automatically gets request/response logging via middleware (no extra work needed).

### 26.8 Naming Conventions

Follow section 11.9 (backend) and 5.10 (frontend) exactly. No creative naming.

### 26.9 Security Defaults

- Validate all inputs via Pydantic (backend) or Zod (frontend).
- Never log sensitive data (PII, PHI, tokens, keys).
- Never put secrets in frontend code.
- Always use parameterized queries (Supabase client handles this).
- Always check authorization in the service layer.

### 26.10 What AI Must Never Do

- **Never scatter raw `fetch` calls in components.** Use the API client layer.
- **Never create duplicate UI components.** Reuse shared primitives.
- **Never hardcode secrets, API keys, or URLs.**
- **Never use `any` as a type** (except for browser API interop with explicit comment).
- **Never skip error handling.** Every operation has a failure path.
- **Never use `print()` or `console.log()` for production logging.** Use structured loggers.
- **Never write a migration that drops data without a backup strategy.**
- **Never bypass RLS** without explicit justification and audit logging.
- **Never use implicit timeouts.** Set explicit values on every remote call.
- **Never retry mutations blindly.** Check idempotency.
- **Never generate code without types.** All functions have typed signatures.
- **Never create a file > 300 lines** without splitting it.
- **Never use magic strings.** Define constants or enums.
- **Never mix concerns in a single file** (e.g., route handler + service logic + DB query).

---

## 27. Engineering Anti-Patterns

### Do Not Do This

| Anti-Pattern | Why It's Wrong | Do This Instead |
|-------------|----------------|-----------------|
| **Duplicate UI components across pages** | Drift, inconsistency, double the maintenance | Use shared `components/ui/` primitives |
| **Raw `fetch` calls scattered in components** | No centralized error handling, no auth injection, no telemetry | Use `lib/api/client.ts` |
| **Business logic in route handlers** | Untestable, mixed concerns, grows into god functions | Extract to service layer |
| **Provider SDK logic leaking everywhere** | Provider change = grep + pray | Wrap in adapters with stable interfaces |
| **Missing timeouts on remote calls** | Hung requests, resource exhaustion, cascading failures | Explicit `timeout` on every call |
| **Blind retries on mutations** | Duplicate charges, double bookings, data corruption | Idempotency keys + controlled retry policy |
| **Non-idempotent writes** | Double-click → duplicate records | Idempotency-Key header + backend dedup |
| **Inconsistent error response shapes** | Frontend can't reliably parse errors | Standard `{ error: { code, message, details, request_id } }` |
| **Unstructured logs** | Unparseable, unsearchable, no correlation | Structured JSON with correlation_id |
| **Secrets in code or config files** | One git push away from compromise | Supabase Vault + env vars at runtime |
| **Bypassing RLS** | Multi-tenant data leak | RLS on every table, service-role only in backend |
| **Giant files with mixed concerns** | Unreadable, unreviewable, merge conflicts | Split by layer: route / service / repository / adapter |
| **Weak typing and magic strings** | Runtime errors, no IDE support, silent failures | Pydantic models, TypeScript interfaces, enums |
| **No correlation IDs** | Can't trace a request across services | `x-request-id` on every request, propagated everywhere |
| **Fragile environment config** | Works locally, breaks in staging, mystery in production | Pydantic Settings with validation, crash on missing |
| **Over-coupled frontend/backend** | Frontend breaks when backend response changes | Typed contracts, versioned APIs, generated types |
| **`console.log` in production** | No structure, no level, no context, can leak PII | Structured logger with levels and redaction |
| **`except Exception: pass`** | Swallowed errors = invisible bugs | Handle, log, re-raise, or recover |
| **`SELECT *` in production** | Fetches unnecessary data, breaks on schema changes | Specify columns explicitly |
| **Shared mutable test state** | Flaky tests, order-dependent failures | Each test creates and cleans its own data |
| **Deploying without post-deploy checks** | Broken deploy goes unnoticed | Health checks, smoke tests, dashboard monitoring |
| **Manual production changes** | Unreproducible, undocumented, unrevertable | Everything in source control |

---

## 28. Reference Implementation Guidance

### 28.1 Shared Frontend Component

```tsx
// components/ui/badge.tsx
import { cn } from "@/lib/utils/cn";

const variants = {
  blue: "bg-accent-blue-soft text-accent-blue",
  green: "bg-state-success-soft text-state-success",
  amber: "bg-accent-amber-soft text-accent-amber",
  red: "bg-state-error-soft text-state-error",
  lavender: "bg-accent-lavender-soft text-accent-lavender",
  neutral: "bg-neutral-150 text-text-tertiary",
} as const;

interface BadgeProps {
  variant?: keyof typeof variants;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant = "neutral", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
```

### 28.2 Typed API Client

```typescript
// lib/api/calls.ts
import { apiClient } from "./client";
import type { Call, PaginatedResponse, CallListParams } from "@/types";

export const callsApi = {
  list: (params: CallListParams) =>
    apiClient<PaginatedResponse<Call>>(
      `/v1/calls?${new URLSearchParams(params as Record<string, string>)}`
    ),

  get: (id: string) =>
    apiClient<Call>(`/v1/calls/${id}`),

  resolve: (id: string, notes: string) =>
    apiClient<Call>(`/v1/calls/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ notes }),
      headers: { "Idempotency-Key": crypto.randomUUID() },
    }),
};
```

### 28.3 Frontend Error Boundary

```tsx
// components/ui/error-boundary.tsx
"use client";

import { AlertCircle } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-12 w-12 rounded-full bg-state-error-soft flex items-center justify-center mb-4">
        <AlertCircle className="h-6 w-6 text-state-error" />
      </div>
      <h2 className="text-lg font-semibold text-text-primary mb-2">
        Something went wrong
      </h2>
      <p className="text-sm text-text-secondary mb-6 max-w-md">
        We encountered an unexpected error. Please try again or contact support
        if the problem persists.
      </p>
      <button
        onClick={reset}
        className="rounded-xl bg-accent-blue px-5 py-2.5 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
```

### 28.4 FastAPI Route + Service + Repository Flow

```python
# api/routes/knowledge_base.py
@router.post("", response_model=KnowledgeEntryResponse, status_code=201)
async def create_entry(
    request: Request,
    body: KnowledgeEntryCreateRequest,
    clinic: Clinic = Depends(get_current_clinic),
    service: KnowledgeBaseService = Depends(get_kb_service),
):
    idempotency_key = request.headers.get("Idempotency-Key")
    return await service.create_entry(
        clinic_id=clinic.id,
        data=body,
        idempotency_key=idempotency_key,
    )

# services/knowledge_base_service.py
class KnowledgeBaseService:
    async def create_entry(
        self,
        clinic_id: str,
        data: KnowledgeEntryCreateRequest,
        idempotency_key: str | None = None,
    ) -> KnowledgeEntryResponse:
        if idempotency_key:
            existing = await self._idempotency_repo.check(idempotency_key)
            if existing:
                return KnowledgeEntryResponse(**existing)

        entry = KnowledgeEntry(
            clinic_id=clinic_id,
            question=data.question,
            answer=data.answer,
            category=data.category,
        )
        saved = await self._kb_repo.create(entry)

        if idempotency_key:
            await self._idempotency_repo.store(
                idempotency_key, KnowledgeEntryResponse.from_domain(saved).model_dump()
            )

        return KnowledgeEntryResponse.from_domain(saved)

# repositories/knowledge_base_repository.py
class KnowledgeBaseRepository:
    async def create(self, entry: KnowledgeEntry) -> KnowledgeEntry:
        result = await self._db.table("knowledge_base_entries").insert({
            "clinic_id": str(entry.clinic_id),
            "question": entry.question,
            "answer": entry.answer,
            "category": entry.category,
            "active": True,
        }).execute()
        return KnowledgeEntry.from_row(result.data[0])
```

### 28.5 Standardized Error Model

```python
# Raising domain errors in services
async def get_call(self, call_id: str, clinic_id: str) -> Call:
    call = await self._call_repo.get_by_id(call_id)
    if not call:
        raise NotFoundError("Call", call_id)
    if call.clinic_id != clinic_id:
        raise AuthorizationError("Cannot access calls from another clinic")
    return call

# Automatic HTTP mapping via exception handler (Section 13.2)
# NotFoundError → 404 { "error": { "code": "NOT_FOUND", "message": "Call not found", ... } }
# AuthorizationError → 403 { "error": { "code": "AUTHORIZATION_ERROR", ... } }
```

### 28.6 Resilient External Provider Client

```python
# adapters/stt/deepgram.py
import httpx
from src.core.errors import ProviderError, TimeoutError
from src.core.resilience import retry_with_backoff

class DeepgramSTTAdapter(STTAdapter):
    def __init__(self, api_key: str, timeout: float = 10.0):
        self._client = httpx.AsyncClient(
            base_url="https://api.deepgram.com/v1",
            headers={"Authorization": f"Token {api_key}"},
            timeout=httpx.Timeout(connect=2.0, read=timeout, write=5.0, pool=5.0),
        )

    async def transcribe(self, audio_bytes: bytes, language: str = "en") -> str:
        async def _do_transcribe():
            try:
                response = await self._client.post(
                    "/listen",
                    content=audio_bytes,
                    params={"model": "nova-3", "language": language},
                )
                response.raise_for_status()
                data = response.json()
                return data["results"]["channels"][0]["alternatives"][0]["transcript"]
            except httpx.TimeoutException as e:
                raise TimeoutError("deepgram_transcribe", self._client.timeout.read) from e
            except httpx.HTTPStatusError as e:
                retryable = e.response.status_code >= 500
                raise ProviderError("deepgram", str(e), retryable=retryable) from e

        return await retry_with_backoff(
            _do_transcribe,
            max_retries=2,
            retryable_exceptions=(ProviderError,),
        )
```

### 28.7 Structured Log Example

```python
# Using structlog
import structlog

logger = structlog.get_logger()

# In a service method:
async def resolve_call(self, call_id: str, notes: str) -> Call:
    logger.info("Resolving call", call_id=call_id)

    call = await self._call_repo.get_by_id(call_id)
    if not call:
        logger.warning("Call not found for resolution", call_id=call_id)
        raise NotFoundError("Call", call_id)

    call.resolve(notes=notes)
    await self._call_repo.update(call)

    logger.info(
        "Call resolved successfully",
        call_id=call_id,
        duration_seconds=call.duration_seconds,
        intent=call.intent,
    )
    return call

# Output (JSON):
# {
#   "timestamp": "2026-04-14T12:00:00.000Z",
#   "level": "info",
#   "message": "Call resolved successfully",
#   "service": "clina-api",
#   "correlation_id": "req_abc123",
#   "call_id": "call_789",
#   "duration_seconds": 145,
#   "intent": "scheduling"
# }
```

### 28.8 OpenTelemetry Instrumentation Example

```python
from opentelemetry import trace

tracer = trace.get_tracer("clina-api")

class DeepgramSTTAdapter:
    async def transcribe(self, audio_bytes: bytes) -> str:
        with tracer.start_as_current_span(
            "stt.deepgram.transcribe",
            attributes={
                "provider": "deepgram",
                "model": "nova-3",
                "audio_bytes": len(audio_bytes),
            },
        ) as span:
            try:
                result = await self._do_transcribe(audio_bytes)
                span.set_attribute("transcript_length", len(result))
                return result
            except Exception as e:
                span.set_status(trace.Status(trace.StatusCode.ERROR, str(e)))
                span.record_exception(e)
                raise
```

---

## 29. One-Page Summary

### Clina Engineering Style Guide — Quick Reference

**Philosophy:** AWS-Aligned Production Engineering. Reliable, observable, secure, maintainable, consistent.

**Architecture:** Transport → Service → Repository → Adapter. Dependencies flow inward. Thin handlers, explicit business logic.

**Types:** Every function has typed signatures. Pydantic on backend, TypeScript interfaces on frontend. No `any`. No untyped dicts.

**Shared primitives first.** Use `components/ui/` for all standard UI elements. Never create page-local copies of buttons, inputs, cards, badges, modals, or tables.

**Centralized API access.** All network calls go through `lib/api/client.ts` (frontend) or adapter classes (backend). No scattered raw fetch/httpx calls.

**Error handling is mandatory.** Every remote call handles errors. Domain exceptions in services. Standard `{ error: { code, message, details, request_id } }` shape for all API errors. No swallowed exceptions. No raw errors to users.

**Explicit timeouts on every remote call.** 5s API default, 15s LLM, 10s STT/TTS, 2s database. No implicit defaults.

**Controlled retries only.** Exponential backoff + jitter. Max 3 attempts. Safe reads only. Never retry mutations blindly. Retry at one layer.

**Idempotent mutations.** Every create/update endpoint accepts `Idempotency-Key`. Webhook handlers deduplicate by event ID. Double-click safety on all forms.

**Observability built in.** Correlation IDs on every request. Structured JSON logs. OpenTelemetry traces and metrics. No `print()`. No PII in logs.

**Security by default.** Supabase Auth + RLS on every table. Secrets in Vault. No credentials in code. Input validated at boundaries. PHI scanned by Presidio. Audit trail on all data access.

**Provider isolation.** External SDKs are wrapped in adapters with abstract interfaces. Business logic calls the interface, not the SDK. Switching providers = one adapter change.

**Testing is required.** Unit tests for services. Integration tests for APIs. Component tests for shared UI. Test error paths and auth. No over-mocking — mock boundaries, not internals.

**Infrastructure is code.** K8s manifests, Dockerfiles, CI pipelines, migrations — all in source control. No manual production changes.

**Code style:** Python — ruff + mypy strict. TypeScript — Prettier + ESLint + tsc strict. Functions < 30 lines. Files < 300 lines. Descriptive names. No cleverness.

**Ship safely.** Lint + type check + test + build gates on every change. Staging deploys automatically. Production deploys require approval. Post-deploy health checks. Rollback is always possible.

---

*This playbook is a living document. Update it as the stack evolves. Follow it as you write code. If something doesn't make sense, change the playbook — don't silently ignore it.*
