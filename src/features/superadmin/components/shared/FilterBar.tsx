import React from 'react';
import { Search, X } from 'lucide-react';

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterBarProps {
  searchValue: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filters?: {
    key: string;
    label: string;
    value: string;
    options: FilterOption[];
    onChange: (val: string) => void;
  }[];
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
  extraControls?: React.ReactNode;
}

export default function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters,
  onClearFilters,
  hasActiveFilters,
  extraControls,
}: FilterBarProps) {
  return (
    <div className="mb-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#E7EAE6] shadow-sm">
      {/* Search Bar */}
      <div className="relative flex-1 min-w-[200px] max-w-md">
        <Search className="w-4 h-4 text-[#6B7770] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-sm text-[#14201C] placeholder:text-[#6B7770]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55] transition-all"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7770] hover:text-[#14201C] p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown Filters and Extra Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        {filters?.map((f) => (
          <div key={f.key} className="relative">
            <select
              value={f.value}
              onChange={(e) => f.onChange(e.target.value)}
              className="h-10 pl-3 pr-8 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-xs font-semibold text-[#14201C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55] cursor-pointer appearance-none transition-all"
            >
              {f.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {f.label}: {opt.label}
                </option>
              ))}
            </select>
          </div>
        ))}

        {hasActiveFilters && onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="h-10 px-3 rounded-xl border border-dashed border-[#E7EAE6] text-xs font-medium text-[#6B7770] hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear filters</span>
          </button>
        )}

        {extraControls}
      </div>
    </div>
  );
}

