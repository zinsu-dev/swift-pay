import { useNavigate } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpRight, Minus } from 'lucide-react';
import { Button } from '@/components/ui';

const ACTIONS = [
  { id: 'fund', label: 'Fund wallet', path: '/fund', icon: ArrowDownToLine, disabled: false },
  { id: 'send', label: 'Send money', path: '/send', icon: ArrowUpRight, disabled: false },
  { id: 'withdraw', label: 'Withdraw', path: '/withdraw', icon: Minus, disabled: true },
] as const;

/** Quick actions: fund + send navigate; withdraw is disabled with notice. */
export function QuickActions(): React.JSX.Element {
  const navigate = useNavigate();

  return (
    <section aria-label="Quick actions">
      <div className="grid grid-cols-3 gap-2">
        {ACTIONS.map((action) => (
          <div key={action.id} className="flex flex-col items-center gap-1">
            <Button
              variant="secondary"
              size="lg"
              disabled={action.disabled}
              title={action.disabled ? 'Withdrawals are coming soon' : action.label}
              aria-label={action.disabled ? `${action.label} (coming soon)` : action.label}
              onClick={() => navigate(action.path)}
              className="w-full flex-col gap-1 py-3"
            >
              <action.icon aria-hidden size={20} />
              <span className="text-xs">{action.label}</span>
            </Button>
            {action.disabled && (
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-text-secondary">
                Coming soon
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
