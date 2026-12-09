import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';

export interface PlaceholderPageProps {
  title: string;
  hint: string;
}

/** Temporary stand-in until the full screen lands in a later section. */
export function PlaceholderPage({ title, hint }: PlaceholderPageProps): React.JSX.Element {
  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={hint}
        action={
          <Link to="/dashboard">
            <Button variant="secondary" size="sm">
              Back home
            </Button>
          </Link>
        }
      />
      <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
        <p className="text-sm font-semibold text-text">{title} is coming soon</p>
        <p className="mt-1 text-sm text-text-secondary">This screen lands in a later section.</p>
      </div>
    </div>
  );
}
