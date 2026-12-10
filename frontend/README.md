# SwiftPay — mobile-first fintech wallet for Nigeria

React + TypeScript + Vite + Tailwind CSS v4 + React Router + TanStack Query + Zustand + Axios + React Hook Form/Zod + Recharts + MSW (dev mocks) + Vitest + Playwright.

## Overview

SwiftPay is a mobile-first Naira wallet: sign up, fund via Paystack, send money to other users, track spending, and (for staff) review users and flag suspicious activity. Optimistic about nothing involving money — every balance, receipt, and transaction list is confirmed by the backend.

**Demo accounts (mock mode):**

| Role  | Email                | Password   |
| ----- | -------------------- | ---------- |
| User  | `demo@swiftpay.ng`   | `Demo1234` |
| Admin | `admin@swiftpay.ng`  | `Admin1234` |

The mock Paystack checkout always succeeds after ~2 polls; the mock transaction PIN is `1234`.

## Feature list

- **Auth** — register, login, email verification, session bootstrap on reload, inactivity auto-logout with a 30s warning, role-based routes (`/admin/*` → 403 for non-admins).
- **Dashboard** — balance card (hide/show persisted), quick actions, recent transactions, spending chart with screen-reader summary, pending-funding banner.
- **Send money** — recipient search (≥3 chars, debounced), amount entry with fee preview and "use full balance", confirm modal, conditional transaction PIN with lockout, submitting state, success receipt with copyable reference, per-error recovery screens.
- **Fund wallet** — amount + quick chips, fee preview, redirect to Paystack checkout, callback polling (2.5s up to 30s), success/failed/still-processing/not-found states, "check again" resume.
- **Transactions** — URL-driven filters (type/status/flagged/date/search), sorting, pagination, mobile card layout, detail drawer with receipt, flag/unflag (admin).
- **Admin** — overview stats, user directory (search/filter/paginate), user detail with freeze/unfreeze (mandatory reason), transactions review, all guarded by `RequireRole`.
- **Settings** — profile name, change password, theme (light/dark/system), sessions (this device + all devices), transaction-PIN info.

## Tech stack

| Concern      | Choice                                                                 |
| ------------ | ---------------------------------------------------------------------- |
| Build/dev    | Vite 5 + React 18 + TypeScript (strict, `noUncheckedIndexedAccess` off) |
| Styling      | Tailwind CSS v4 (`@theme inline` tokens, class-based dark mode)         |
| Routing      | React Router v6, route-level code splitting via `React.lazy`            |
| Server state | TanStack Query (10s stale, `keepPreviousData`, single-flight refresh)   |
| Client state | Zustand (`authStore` — access token lives **in memory only**)           |
| HTTP         | Axios instance with `withCredentials`, idempotency-key support          |
| Forms        | React Hook Form + Zod (`@hookform/resolvers`)                           |
| Charts       | Recharts (dashboard chunk only)                                         |
| Tests        | Vitest + React Testing Library (+ Playwright E2E)                       |
| Dev backend  | MSW workers + `VITE_USE_MOCKS=true` (fixture data + scenarios)         |

## Architecture notes

- **Server state in TanStack Query, auth in Zustand.** The query cache is the single source of truth for balances, lists, and stats; the auth store holds only `{ user, accessToken, status }`.
- **Access token in memory only.** The refresh token is an httpOnly cookie the JS can never read. On 401 (except auth endpoints) exactly one `/auth/refresh` fires and the original request is retried; on failure the session and cache are cleared and the user is redirected to login. Tokens, passwords, PINs, and amounts never touch `localStorage`/`sessionStorage`/logs — only the theme preference, filter-free `pendingFundingRef`, mock scenario switches, and dismissed-banner flags do.
- **Refresh queue.** Concurrent 401s share one in-flight refresh promise; per-request `_retry` flags prevent loops.
- **Idempotency keys.** Every POST that moves money sends an `Idempotency-Key` header (generated per attempt in `useSendFlow` / on fund submit). Replays return the stored result; same key + different payload returns 409 with the original receipt, which the client treats as success.
- **Polling for Paystack.** The redirect back to `/fund/callback` proves nothing. The client polls `GET /wallet/transactions/:reference` every 2.5s up to 30s; success/failure/pending/abandoned are all backend-reported. References are parsed from `?reference=`, then `?trxref=`, then sessionStorage, validated with Zod, and stripped from the URL after the first read.
- **No optimistic money updates.** Freezes, flags, transfers, and funding all wait for the server, then invalidate `['wallet']`, `['transactions']`, `['spending']`, and `['admin', ...]` as appropriate. Loading skeletons, empty states, and retryable errors are explicit per query.
- **Mock backend.** With `VITE_USE_MOCKS=true`, MSW handlers serve deterministic seeded data (54 users, 120+ transactions). Scenarios are forced via localStorage flags (`swiftpay-mock-*`), and the mock ledger applies transfers/fundings to balances so E2E flows observe real state changes:
  - `swiftpay-mock-auth=expire-once` → next wallet fetch 401s once (exercises the refresh queue).
  - `swiftpay-mock-transfers`, `swiftpay-mock-funding`, `swiftpay-mock-wallet`, `swiftpay-mock-transactions` accept `ok|empty|error|…` per module docs.

## How frontend double-spending is prevented

1. The confirm button disables the moment a transfer starts (`loading` state), so double-click/Enter repeats cannot resubmit.
2. `retry: 0` on all money mutations; retries always reuse the **same** idempotency key.
3. New keys are minted only per attempt (or when the user edits amount/recipient after an error); replays return the stored receipt instead of a second debit.
4. NETWORK_ERROR offers "Check status" (re-fetch recent transactions) *before* "Retry with the same key".
5. Funding generates one key per amount; changing the amount regenerates it, and the Paystack redirect carries a stored reference so the callback reconciles rather than re-inits.
6. Pending states poll the backend; counts only ever change when the server says so.

Frontend role checks are UX only — **the backend must enforce all authorization** (the mock API mirrors this with 403s).

## How to run

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (mocks on via .env)
```

Against a real backend: set `VITE_API_URL` to the API origin and `VITE_USE_MOCKS=false` in `.env`, then `npm run dev`.

## Scripts

| Script            | What it does                                  |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Vite dev server (port 5173)                   |
| `npm run build`   | `tsc -b` + production build                  |
| `npm run lint`    | Type-check (`tsc --noEmit`)                   |
| `npm run test`    | Vitest unit + component suite                 |
| `npm run test:e2e`| Playwright end-to-end suite (starts dev server) |
| `npm run preview` | Serve the production build locally            |

## Test instructions

```bash
npm run lint        # must pass
npm run test        # Vitest + Testing Library, incl. http refresh-queue tests
npm run build       # must pass
npm run test:e2e    # Playwright, 7 flows (see e2e/): auth, fund, send,
                    # double-submit guard, filters persistence, admin/403,
                    # token refresh single-flight
npm run test:e2e -- --headed   # watch it run in a real browser window
```

E2E uses the included Chromium-capable Chrome (`channel: "chrome"`); set `PW_CHANNEL=chromium` and run `npx playwright install --with-deps chromium` if system Chrome is unavailable.

Mock scenarios for manual QA: set the relevant `localStorage` key *before* triggering the flow (e.g. `localStorage.setItem('swiftpay-mock-transfers','insufficient')`), or call the exported `setXxxMockScenario` helper. Keys: `swiftpay-mock-auth=expire-once`, `swiftpay-mock-wallet`, `swiftpay-mock-transactions`, `swiftpay-mock-transfers`, `swiftpay-mock-funding`, `swiftpay-mock-admin` (`forbidden` forces every admin call to 403; `conflict` forces 409s; `error` forces 500s).

**Demo credentials:** user `demo@swiftpay.ng` / `Demo1234`; admin `admin@swiftpay.ng` / `Admin1234`; transaction PIN `1234`; verification token `valid-token`.

## Deployment steps

1. Point `VITE_API_URL` at the production API and set `VITE_USE_MOCKS=false`.
2. `npm run build` — output lands in `dist/`.
3. Serve `dist/` behind any static host with SPA fallback to `/index.html` (see `vercel.json` for Vercel: rewrites + security headers).
4. Security headers ship by default on Vercel (CSP allowing self, the API origin slot, Paystack checkout, and Google Fonts; `frame-ancestors 'none'`; HSTS-friendly). When deploying elsewhere, copy the `vercel.json` headers into your host.

## Project layout

```
frontend/src/
  app/            router (lazy routes), guards, providers, prefetch
  components/     ui kit (tokens only) + ErrorBoundary, OfflineBanner, RouteFocus
  features/
    admin/        hooks, validation, dialogs, pages (overview/users/detail/transactions)
    auth/         store, hooks, pages, validation
    settings/     hooks, validation, SettingsPage
    transactions/ hooks, filters, detail, meta
    transfers/    send-money state machine, steps, validation
    wallet/       balance/hooks, funding (fund + callback), spending
  lib/            api client + endpoints, money/fees/date/greeting, logger, config
  hooks/          useDebouncedValue, useOnlineStatus, useTheme, useDocumentTitle
  mocks/          MSW handlers + deterministic fixtures (dev only)
  types/          ApiError, domain models, admin models
e2e/              Playwright specs (auth, fund, send, transactions, admin, token refresh)
```

## Accessibility & motion

44px touch targets, visible focus rings, keyboard-operable rows/dialogs, `aria-live` status regions, one `h1` per page, per-route document titles, skip-to-content link, focus moves to the page heading on navigation, `prefers-reduced-motion` disables the success-check animation.
