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
      className={`rounded-2xl border border-dashed border-[#E7EAE6] bg-white text-center flex flex-col items-center justify-center ${
        compact ? 'p-8' : 'p-12 sm:p-16'
      }`}
    >
      <div className="w-14 h-14 rounded-2xl bg-[#F8F9F7] border border-[#E7EAE6] flex items-center justify-center text-[#6B7770] mb-4 shadow-sm">
        <Icon className="w-7 h-7 stroke-[1.5]" />
      </div>

      <h3 className="font-display text-lg sm:text-xl font-bold text-[#14201C] tracking-tight">
        {title}
      </h3>

      {description && (
        <p className="text-sm text-[#6B7770] mt-1.5 max-w-sm leading-relaxed">
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {action && (
            action.href ? (
              <a
                href={action.href}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-all"
              >
                {action.label}
              </a>
            ) : (
              <button
                type="button"
                onClick={action.onClick}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-all cursor-pointer"
              >
                {action.label}
              </button>
            )
          )}
          {secondaryAction && (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="px-4 py-2 rounded-xl border border-[#E7EAE6] bg-white text-[#14201C] text-sm font-medium hover:bg-[#F8F9F7] transition-all cursor-pointer"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
