import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  readonly eyebrow?: string;
  readonly title: string;
  readonly description?: string;
  readonly badge?: ReactNode;
  readonly actions?: ReactNode;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  badge,
  actions,
}: SectionHeaderProps) {
  return (
    <header className="flex flex-col gap-3 border-b border-line-subtle pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        {eyebrow ? (
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-medical-blue">
            {eyebrow}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink-primary sm:text-[1.65rem]">
            {title}
          </h1>
          {badge}
        </div>
        {description ? (
          <p className="max-w-3xl text-sm leading-relaxed text-ink-secondary">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
