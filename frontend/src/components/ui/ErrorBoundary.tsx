import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly title?: string;
  readonly description?: string;
  readonly fallback?: ReactNode;
  readonly onReset?: () => void;
  readonly onError?: (error: Error) => void;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly errorMessage: string | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[VirtualAnatomyLab] Captured boundary error:', error, errorInfo);
    this.props.onError?.(error);
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-xl border border-line-default bg-surface p-8 text-center shadow-card"
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-status-danger-soft text-status-danger">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-ink-primary">
            {this.props.title ?? 'Component failed to render'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
            {this.props.description ??
              'An isolated error prevented this panel from rendering cleanly.'}
          </p>
          {this.state.errorMessage ? (
            <p className="mt-3 max-w-lg rounded-md bg-surface-subtle px-3 py-1.5 font-mono text-xs text-ink-muted">
              {this.state.errorMessage}
            </p>
          ) : null}
          <div className="mt-5">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={this.handleReset}
            >
              Retry panel
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
