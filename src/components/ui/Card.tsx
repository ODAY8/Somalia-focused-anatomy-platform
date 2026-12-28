import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({
  elevated = false,
  className = '',
  children,
  ...props
}) => (
  <div
    className={`rounded-xl border border-[var(--border-default)] ${
      elevated ? 'bg-[var(--bg-elevated)] shadow-sm' : 'bg-[var(--bg-surface)]'
    } text-[var(--text-primary)] ${className}`}
    {...props}
  >
    {children}
  </div>
);

interface PanelHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
}

export const PanelHeader: React.FC<PanelHeaderProps> = ({
  title,
  subtitle,
  icon,
  actions,
}) => (
  <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] px-4 py-3">
    <div className="flex items-center gap-2.5 min-w-0">
      {icon && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-[var(--text-muted)] truncate">{subtitle}</p>
        )}
      </div>
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
  </div>
);
