import type { ReactNode } from 'react';

export interface EmptyStateProps {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly meta?: string;
  readonly action?: ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  meta,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-default bg-surface-subtle/60 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-soft-blue-border bg-soft-blue text-medical-blue">
        {icon}
      </div>
      <h3 className="font-display text-base font-semibold text-ink-primary">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">
        {description}
      </p>
      {meta ? (
        <p className="mt-3 font-mono text-xs text-ink-muted">{meta}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
