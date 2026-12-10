import React, { type ReactNode } from 'react';

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  timeFilter?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  height?: string;
  className?: string;
}

export default function ChartCard({
  title,
  subtitle,
  timeFilter,
  actions,
  children,
  height = 'h-72',
  className = '',
}: ChartCardProps) {
  return (
    <div className={`rounded-2xl border border-[#E7EAE6] bg-white p-5 sm:p-6 shadow-sm ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-[#14201C] tracking-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#6B7770] mt-0.5">{subtitle}</p>
          )}
        </div>

        {(timeFilter || actions) && (
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {timeFilter}
            {actions}
          </div>
        )}
      </div>

      <div className={`w-full ${height} flex items-center justify-center`}>
        {children}
      </div>
    </div>
  );
}
