# SwiftPay — Fintech Wallet Design System

Mobile-first wallet for Nigerians. **React + TypeScript + Tailwind CSS + shadcn-style ui + Recharts.**

App name: **SwiftPay** (replaces `[AppName]`). Primary: **deep trust green** `brand-600 #1C6E4F` (50–950 scale in `tailwind.config.ts`).

## Run it

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

Routes: `/` dashboard · `/send` send-money flow · `/transactions` filters + drawer · `/admin` users table · `/design-system` **full preview (deliverable 4)**

## What's inside

- **Tokens:** `src/index.css` (CSS vars, light/dark) + `tailwind.config.ts` (brand 50–950, neutrals, semantics, type, spacing, radius, shadow, breakpoints, z-index, motion)
- **Money:** `src/lib/money.ts` — `formatNaira(kobo)`, `parseNairaToKobo()`, integer-kobo only
- **Components (`src/components/ui/`):** Button, Input, PasswordInput, MoneyInput, OtpInput, Select, SearchField, Modal, Drawer, ConfirmDialog, Toast, BalanceCard, TransactionRow, StatusBadge, DataTable, Tabs, Pagination, Avatar, Skeleton, States (Empty/Error/Loading/Success), Card, Navigation (Sidebar + BottomNav)
- **Patterns (`src/components/patterns/`):** LoginForm, Dashboard, SendMoneyFlow, TransactionsList, AdminUsersTable
- **Docs:** `DESIGN_PRINCIPLES.md`, `USAGE_GUIDELINES.md`

## Rules enforced

- 44px targets, focus rings, keyboard nav, `aria-*` labels, AA contrast
- Credit = success `+`, debit = neutral `−`; no one-off colors/spacing
- Every screen has loading / empty / error / success
