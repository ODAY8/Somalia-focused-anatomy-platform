import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'touch';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[34px] px-3 py-1.5 text-xs',
  md: 'min-h-[38px] px-3.5 py-2 text-xs',
  touch: 'min-h-[44px] px-4 py-2.5 text-sm',
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold hover:brightness-110',
  secondary:
    'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium hover:bg-[var(--bg-subtle)]',
  ghost:
    'border border-transparent bg-transparent text-[var(--text-secondary)] font-medium hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
  danger:
    'border border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-200 font-medium hover:bg-rose-500/25',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 rounded-lg transition disabled:opacity-45 disabled:cursor-not-allowed ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
    {...props}
  />
);
