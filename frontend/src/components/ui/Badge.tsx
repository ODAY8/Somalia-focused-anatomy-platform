import type { ReactNode } from 'react';

export type BadgeVariant = 'info' | 'neutral' | 'success' | 'warning' | 'navy';

export interface BadgeProps {
  readonly children: ReactNode;
  readonly variant?: BadgeVariant;
  readonly className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  info: 'bg-soft-blue text-medical-blue border-soft-blue-border',
  neutral: 'bg-surface-subtle text-ink-secondary border-line-subtle',
  success: 'bg-status-success-soft text-status-success border-transparent',
  warning: 'bg-status-warning-soft text-status-warning border-transparent',
  navy: 'bg-navy text-ink-inverse border-navy-border',
};

export function Badge({
  children,
  variant = 'neutral',
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${VARIANT_CLASSES[variant]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
