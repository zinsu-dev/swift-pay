# SwiftPay — mobile-first fintech wallet for Nigerians

Monorepo with two workspaces:

- **`frontend/`** — the app. React + TypeScript + Vite + Tailwind CSS v4, React Router, TanStack Query, Zustand. See [`frontend/README.md`](frontend/README.md) for the full guide (features, architecture, scripts, testing, deployment).
- **`backend/`** — reserved for the API (currently empty; the frontend runs against MSW mocks with `VITE_USE_MOCKS=true`).

Quick start:

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173 — log in with demo@swiftpay.ng / Demo1234
```

Quality gates (all must pass): `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`. CI runs all four on push/PR (`.github/workflows/ci.yml` lives next to the frontend code it checks).
