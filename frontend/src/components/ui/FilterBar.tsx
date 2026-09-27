import React, { useState, useEffect } from 'react';
import { Search, Filter, X, RotateCcw } from 'lucide-react';

export interface FilterChip {
  key: string;
  label: string;
  value: string | number;
  displayValue: string;
}

export interface FilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  chips?: FilterChip[];
  onRemoveChip?: (key: string) => void;
  onClearAllChips?: () => void;
  filtersContent?: React.ReactNode;
  isFiltersOpen?: boolean;
  onToggleFilters?: () => void;
  actions?: React.ReactNode;
  resultCount?: number;
  className?: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'جستجو در عنوان، نام، کد...',
  chips = [],
  onRemoveChip,
  onClearAllChips,
  filtersContent,
  isFiltersOpen: controlledIsOpen,
  onToggleFilters,
  actions,
  resultCount,
  className = '',
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isFiltersOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const toggleFilters = onToggleFilters || (() => setInternalIsOpen(!internalIsOpen));

  // Local search state with 350ms debounce
  const [localSearch, setLocalSearch] = useState(searchValue);

  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (localSearch !== searchValue) {
        onSearchChange(localSearch);
      }
    }, 350);
    return () => clearTimeout(handler);
  }, [localSearch, searchValue, onSearchChange]);

  const activeChips = chips.filter((c) => c.value !== undefined && c.value !== '' && c.value !== 'ALL');
  const activeFilterCount = activeChips.length;

  return (
    <div className={`space-y-3 ${className}`} dir="rtl">
      {/* Top row: Search input + Filters toggle + Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {/* Search input with icons */}
        <div className="relative flex-1 min-w-[200px]">
          <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#7C877F]">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pr-10 pl-9 py-2.5 bg-white border border-[#DDE4DC] rounded-xl text-xs sm:text-sm text-[#26332C] placeholder:text-[#7C877F]/60 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-colors shadow-nature-sm"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                onSearchChange('');
              }}
              className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#7C877F] hover:text-[#26332C] transition cursor-pointer"
              title="پاک کردن جستجو"
              aria-label="پاک کردن جستجو"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Toggle & Primary Action */}
        <div className="flex items-center gap-2 shrink-0 justify-between sm:justify-end">
          {filtersContent && (
            <button
              type="button"
              onClick={toggleFilters}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition shadow-nature-sm cursor-pointer ${
                isFiltersOpen || activeFilterCount > 0
                  ? 'bg-brand-50 text-brand-700 border-brand-200'
                  : 'bg-white text-[#46534B] border-[#DDE4DC] hover:bg-[#EEF2EA]'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>فیلترها</span>
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 flex items-center justify-center rounded-full bg-brand-700 text-white text-[11px] font-mono font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}

          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      </div>

      {/* Expandable Filters Panel */}
      {filtersContent && isFiltersOpen && (
        <div className="p-4 bg-[#FAFBF7] rounded-2xl border border-[#DDE4DC] animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#DDE4DC] text-xs font-bold text-[#26332C]">
            <span className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-brand-600" />
              تنظیم فیلترهای پیشرفته
            </span>
            {activeFilterCount > 0 && onClearAllChips && (
              <button
                type="button"
                onClick={onClearAllChips}
                className="text-[#7C877F] hover:text-[#B85C5C] flex items-center gap-1 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>حذف همه فیلترها</span>
              </button>
            )}
          </div>
          {filtersContent}
        </div>
      )}

      {/* Active Filter Chips Bar */}
      {(activeChips.length > 0 || resultCount !== undefined) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          {activeChips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#7C877F] ml-1">فیلترهای فعال:</span>
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-[#EEF2EA] text-[#26332C] border border-[#DDE4DC] font-medium"
                >
                  <span className="text-[#7C877F]">{chip.label}:</span>
                  <span className="font-bold text-[#26332C]">
                    {chip.displayValue}
                  </span>
                  {onRemoveChip && (
                    <button
                      type="button"
                      onClick={() => onRemoveChip(chip.key)}
                      className="p-0.5 text-[#7C877F] hover:text-[#B85C5C] rounded-sm transition cursor-pointer"
                      aria-label={`حذف فیلتر ${chip.label}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}
              {onClearAllChips && activeChips.length > 1 && (
                <button
                  type="button"
                  onClick={onClearAllChips}
                  className="mr-2 text-[#B85C5C] hover:underline font-medium cursor-pointer"
                >
                  پاک کردن همه
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          {resultCount !== undefined && (
            <div className="text-[#7C877F] font-mono text-[11px] mr-auto">
              <span className="font-bold text-[#26332C]">
                {resultCount.toLocaleString('fa-IR')}
              </span>{' '}
              نتیجه یافت شد
            </div>
          )}
        </div>
      )}
    </div>
  );
};
