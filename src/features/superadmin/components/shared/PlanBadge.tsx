import React from 'react';

export type PlanKey = 'silver' | 'gold' | 'platinum' | string;

export interface PlanBadgeProps {
  plan: PlanKey;
  size?: 'sm' | 'md' | 'lg';
  showPrice?: boolean;
}

const planConfigs: Record<
  string,
  { label: string; bg: string; text: string; border: string; monthly: string }
> = {
  silver: {
    label: 'Silver',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
    monthly: '₹4,999/mo',
  },
  gold: {
    label: 'Gold',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-300',
    monthly: '₹12,999/mo',
  },
  platinum: {
    label: 'Platinum',
    bg: 'bg-[#0F2D2A]',
    text: 'text-emerald-300',
    border: 'border-emerald-800',
    monthly: '₹29,999/mo',
  },
};

export default function PlanBadge({ plan, size = 'md', showPrice = false }: PlanBadgeProps) {
  const key = plan ? plan.toLowerCase() : 'silver';
  const cfg = planConfigs[key] || planConfigs.silver;

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold border uppercase tracking-wider ${cfg.bg} ${cfg.text} ${cfg.border} ${sizeClasses}`}
    >
      <span>{cfg.label}</span>
      {showPrice && (
        <span className="opacity-75 font-normal lowercase tracking-normal">
          · {cfg.monthly}
        </span>
      )}
    </span>
  );
}
