import React, { type ReactNode } from 'react';
import { type LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
    label?: string;
  };
  pill?: ReactNode;
  subtitle?: string;
  onClick?: () => void;
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  iconColor = 'text-[#3A8A55]',
  iconBg = 'bg-emerald-50 border-emerald-100',
  trend,
  pill,
  subtitle,
  onClick,
}: StatCardProps) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-[#E7EAE6] bg-white p-5 shadow-sm transition-all duration-200 ${
        onClick ? 'cursor-pointer hover:shadow-md hover:border-[#3A8A55]/40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {Icon && (
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${iconBg} ${iconColor}`}
            >
              <Icon className="w-5 h-5" />
            </div>
          )}
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">
            {label}
          </span>
        </div>

        {pill ? (
          pill
        ) : trend ? (
          <div
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
              trend.isPositive !== false
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {trend.isPositive !== false ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            <span>{trend.value}</span>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-2">
        <div className="font-display text-3xl font-extrabold text-[#14201C] tracking-tight">
          {value}
        </div>
      </div>

      {(trend?.label || subtitle) && (
        <div className="text-xs text-[#6B7770] mt-1.5 flex items-center gap-1.5">
          <span>{trend?.label || subtitle}</span>
        </div>
      )}
    </div>
  );
}
