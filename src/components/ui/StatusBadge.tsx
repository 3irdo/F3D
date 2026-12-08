import React from 'react';
import type { StatusTone } from '../../lib/labels';

interface StatusBadgeProps {
  tone?: StatusTone;
  children: React.ReactNode;
  className?: string;
}

const toneClasses: Record<StatusTone, string> = {
  neutral: 'border-line bg-muted text-ink-muted',
  info: 'border-brand/20 bg-brand/10 text-brand-strong',
  success: 'border-success/20 bg-success/10 text-success',
  warning: 'border-warning/25 bg-warning/10 text-ink',
  danger: 'border-danger/20 bg-danger/10 text-danger',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = 'neutral',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${toneClasses[tone]} ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${tone === 'warning' ? 'bg-warning' : 'bg-current'}`}
        aria-hidden="true"
      />
      {children}
    </span>
  );
};
