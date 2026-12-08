import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'warning';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
}) => {
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">{title}</p>
          <p
            className={`mt-2 text-3xl font-semibold tracking-tight tabular-nums ${
              tone === 'warning' ? 'text-warning' : 'text-ink'
            }`}
          >
            {value}
          </p>
          {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
        </div>
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-line bg-muted text-ink-muted">
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
};
