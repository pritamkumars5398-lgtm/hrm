import React from 'react';
import { type LucideIcon, Inbox } from 'lucide-react';

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  secondaryAction?: {
    label: string;
    onClick?: () => void;
  };
  compact?: boolean;
}

export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-hairline bg-white text-center flex flex-col items-center justify-center ${
        compact ? 'p-8' : 'p-12 sm:p-16'
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-paper border border-hairline flex items-center justify-center text-muted mb-4">
        <Icon className="w-7 h-7 stroke-[1.5]" />
      </div>

      <h3 className="font-display text-lg sm:text-xl font-bold text-ink tracking-tight">
        {title}
      </h3>

      {description && (
        <p className="text-sm text-muted mt-1.5 max-w-sm leading-relaxed">
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {action && (
            action.href ? (
              <a
                href={action.href}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-pine to-pine text-white text-sm font-semibold hover:opacity-95 transition-all"
              >
                {action.label}
              </a>
            ) : (
              <button
                type="button"
                onClick={action.onClick}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-pine to-pine text-white text-sm font-semibold hover:opacity-95 transition-all cursor-pointer"
              >
                {action.label}
              </button>
            )
          )}
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="px-4 py-2 rounded-xl border border-hairline bg-white text-ink text-sm font-medium hover:bg-paper transition-all cursor-pointer"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
