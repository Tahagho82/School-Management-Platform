import React from 'react';
import { ChevronRight, ChevronLeft, ChevronsRight, ChevronsLeft } from 'lucide-react';

export interface PaginationProps {
  page?: number;
  currentPage?: number;
  totalPages: number;
  total?: number;
  totalItems?: number;
  limit: number;
  onPageChange: (newPage: number) => void;
  onLimitChange?: (newLimit: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  page: pageProp,
  currentPage,
  totalPages,
  total: totalProp,
  totalItems,
  limit,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 20, 50, 100],
  className = '',
}) => {
  const page = pageProp ?? currentPage ?? 1;
  const total = totalProp ?? totalItems ?? 0;
  if (total === 0 || totalPages <= 1 && !onLimitChange) {
    if (total === 0) return null;
  }

  const startRecord = Math.min(total, (page - 1) * limit + 1);
  const endRecord = Math.min(total, page * limit);

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push('...');

      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);

      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) pages.push(i);
      }

      if (page < totalPages - 2) pages.push('...');
      if (!pages.includes(totalPages)) pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 py-3 sm:py-3.5 px-3 sm:px-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 ${className}`}
      dir="rtl"
    >
      {/* Records count & page size select */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-start">
        <div className="text-[11px] sm:text-xs">
          نمایش{' '}
          <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
            {startRecord.toLocaleString('fa-IR')}
          </span>{' '}
          تا{' '}
          <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
            {endRecord.toLocaleString('fa-IR')}
          </span>{' '}
          از{' '}
          <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
            {total.toLocaleString('fa-IR')}
          </span>{' '}
          مورد
        </div>

        {onLimitChange && (
          <div className="flex items-center gap-1.5 mr-auto sm:mr-3">
            <span className="text-[11px] sm:text-xs text-slate-500">تعداد:</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 w-full sm:w-auto">
          {/* First page - hidden on mobile */}
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={page <= 1}
            className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition"
            title="صفحه اول"
            aria-label="صفحه اول"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>

          {/* Previous page */}
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="p-1.5 sm:p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition min-w-[38px] min-h-[38px] sm:min-w-[32px] sm:h-[32px] flex items-center justify-center"
            title="صفحه قبل"
            aria-label="صفحه قبل"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Mobile compact page indicator */}
          <span className="sm:hidden px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-mono font-medium text-slate-700 dark:text-slate-300">
            {page.toLocaleString('fa-IR')} از {totalPages.toLocaleString('fa-IR')}
          </span>

          {/* Desktop Page numbers */}
          <div className="hidden sm:flex items-center gap-1 mx-1">
            {getPageNumbers().map((p, idx) => {
              if (p === '...') {
                return (
                  <span key={`ellipsis-${idx}`} className="px-2 text-slate-400 select-none">
                    ...
                  </span>
                );
              }

              const isCurrent = p === page;
              return (
                <button
                  key={`page-${p}`}
                  type="button"
                  onClick={() => onPageChange(Number(p))}
                  className={`min-w-[30px] h-[30px] flex items-center justify-center rounded-lg text-xs font-mono font-medium transition ${
                    isCurrent
                      ? 'bg-brand-600 text-white shadow-xs font-bold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                  }`}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  {Number(p).toLocaleString('fa-IR')}
                </button>
              );
            })}
          </div>

          {/* Next page */}
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="p-1.5 sm:p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition min-w-[38px] min-h-[38px] sm:min-w-[32px] sm:h-[32px] flex items-center justify-center"
            title="صفحه بعد"
            aria-label="صفحه بعد"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Last page - hidden on mobile */}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={page >= totalPages}
            className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition"
            title="صفحه آخر"
            aria-label="صفحه آخر"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
