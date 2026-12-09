import { Link, Route, Routes } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { formatNaira } from '@/lib/money';
import { ComponentsPreview } from '@/features/dev/ComponentsPreview';

/** TEMPORARY Section 1 smoke-test screen. Replaced by wallet screens in Section 3+. */
function SmokeScreen(): React.JSX.Element {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <section
        aria-label="Wallet balance"
        className="w-full max-w-sm rounded-xl border border-border bg-surface p-6"
      >
        <p className="text-sm font-medium text-text-secondary">Total balance</p>
        <p data-testid="balance" className="money mt-1 text-3xl font-bold text-text">
          {formatNaira(15005000)}
        </p>
        <p className="mt-1 text-sm text-text-muted">Smoke test — Section 1 shell</p>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={dark}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-brand px-4 font-semibold text-brand-foreground transition-colors hover:bg-brand-hover"
        >
          {dark ? <Sun aria-hidden size={18} /> : <Moon aria-hidden size={18} />}
          {dark ? 'Switch to light mode' : 'Switch to dark mode'}
        </button>
        <Link
          to="/dev/components"
          className="mt-3 flex min-h-[44px] items-center justify-center rounded-md text-sm font-semibold text-brand hover:underline"
        >
          View component library →
        </Link>
      </section>
    </main>
  );
}

export default function App(): React.JSX.Element {
  return (
    <Routes>
      <Route index element={<SmokeScreen />} />
      {/* DEV ONLY — Section 2 component catalog. No production links point here. */}
      <Route path="dev/components" element={<ComponentsPreview />} />
      <Route path="*" element={<SmokeScreen />} />
    </Routes>
  );
}
