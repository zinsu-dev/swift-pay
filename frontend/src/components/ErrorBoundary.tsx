import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';
import { logger } from '@/lib/logger';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Shown above the fallback actions so the right screen can be identified. */
  context?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches render errors below it. Shows a friendly fallback with recovery
 * actions — never a blank screen, never a stack trace in production.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

    componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.reportError(error, { context: this.props.context ?? 'unknown', componentStack: info.componentStack?.slice(0, 500) ?? 'n/a' });
  }

  private reset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-4" role="alert">
        <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10">
            <AlertTriangle aria-hidden size={24} className="text-danger" />
          </span>
          <h2 className="mt-3 text-xl font-bold text-text">Something went wrong</h2>
          <p className="mt-1 text-sm text-text-secondary">
            {this.props.context ? `We couldn't load ${this.props.context}. ` : ''}Your money is safe — try again or head back.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Button onClick={this.reset} className="w-full">
              Try again
            </Button>
            <Link to="/dashboard" className="block w-full">
              <Button variant="secondary" className="w-full">
                Go to dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }
}
