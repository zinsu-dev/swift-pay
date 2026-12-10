# SwiftPay — Usage Guidelines (Do / Don't)

## Money
- ✅ DO store/transmit **integer kobo**; display with `formatNaira(kobo)` / `formatSignedNaira(kobo, type)`.
- ❌ DON'T use floats, `toFixed` in UI, or hand-rolled `₦` strings.
- ✅ DO mark money with `data-money="true"` / `.tnum` so numerals align.
- ❌ DON'T show a raw number without currency context.

## Color & emphasis
- ✅ DO use `brand-600` primary for the single screen goal; secondary/ghost for the rest.
- ❌ DON'T place two primaries side-by-side, or invent hexes.
- ✅ DO use success/pending/failed tones from `StatusBadge`.
- ❌ DON'T encode status by color alone — always include text.

## Touch & a11y
- ✅ DO keep targets ≥44px, visible `:focus-visible` rings, `aria-label` on icon-only buttons.
- ❌ DON'T disable zoom, remove outlines, or use placeholder as label.
- ✅ DO announce toasts via `aria-live`, errors via `role="alert"`.
- ✅ DO keep every `aria-label` a superset of the visible text (WCAG 2.5.3) — if a button shows an amount, name, or date, the label must contain it.
- ❌ DON'T put `opacity-*` on light text over brand fills; hierarchy comes from size/weight, and `--text-muted` is already the lightest AA-safe small text.
- ✅ DO reach for radiogroup/radio semantics for single-select option sets (spending range, filters). Only use real tabs when panels exist.
- ✅ DO put inline links on tinted/semantic backgrounds in high-contrast `text-text` with a `decoration-brand` underline.

## Layout
- ✅ DO use the 4px spacing scale, `app-shell` gutters, bottom-nav padding (`pb-24 md:pb-10`).
- ❌ DON'T add arbitrary margins/paddings or custom breakpoints.

## States
- ✅ DO implement all four: `LoadingState` → `EmptyState` / `ErrorState` → success content.
- ❌ DON'T leave blank screens, infinite spinners, or dead-end errors (always offer retry/next action).

## Copy (Nigerian context)
- ✅ DO write plain English + bank names users know (GTBank, Kuda, OPay, Moniepoint); show fees before pay.
- ❌ DON'T use jargon ("interchange", "ledger") or promise instant settlement you can't guarantee.

## Dark mode
- ✅ DO audit every new screen with the header theme toggle; semantic tokens adapt automatically.
- ❌ DON'T hardcode white/black surfaces — use `bg-surface`, `text-text-primary`, `border-border`.
