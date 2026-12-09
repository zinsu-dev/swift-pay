# SwiftPay — Design Principles

> Mobile-first fintech wallet for Nigerians. Trustworthy, modern, calm, clear. Secure but not corporate.

1. **Trust before delight.** Money screens lead with clarity: exact Naira figures, fees upfront, confirmations before irreversibility. Decoration never competes with the amount.
2. **Mobile first, thumb-first.** Primary actions are full-width, ≥44px, bottom-reachable. Desktop expands the same layout (sidebar) — it never invents a different flow.
3. **One truth for money.** Amounts are integer kobo end-to-end, rendered only by `formatNaira(kobo)` with tabular numerals. No floats, no ad-hoc formatting, no one-off colors for credit/debit.
4. **Calm semantics.** Success/warning/danger/info come only from tokens. Credit is success + “+”, debit is neutral “−”. Pending is always labelled, never color-only.
5. **Every state designed.** Loading, empty, error, and success are first-class screens — not afterthoughts. Skeletons match layout; empty states offer the next action; errors offer retry.
6. **Private by default.** Balances hide with one tap (danfo rule). PIN/OTP fields never reveal values, pastes are sanitized, sessions announce politely to screen readers.
7. **No invention.** If a color, spacing, radius, or shadow isn't a token, it doesn't ship. Consistency across 50 screens beats cleverness on one.
