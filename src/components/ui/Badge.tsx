import React from 'react';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
  info:
    'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]',
  success:
    'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200',
  warning:
    'border-amber-500/40 bg-amber-500/12 text-amber-800 dark:text-amber-200',
  danger:
    'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-200',
};

export const Badge: React.FC<BadgeProps> = ({
  tone = 'neutral',
  className = '',
  children,
  ...props
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    {...props}
  >
    {children}
  </span>
);
