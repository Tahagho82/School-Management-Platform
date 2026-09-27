'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface DetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: 'md' | 'lg' | 'xl';
}

export function DetailDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  description,
  children,
  footer,
  width = 'lg',
}: DetailDrawerProps) {
  const displaySubtitle = subtitle || description;
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widthClass = {
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
  }[width];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" dir="rtl">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 left-0 max-w-full flex pl-0 sm:pl-10">
        <div
          className={`w-screen ${widthClass} bg-white dark:bg-slate-900 shadow-2xl border-r border-slate-200 dark:border-slate-800 flex flex-col transform transition ease-in-out duration-300 animate-in slide-in-from-left`}
        >
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/40">
            <div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">{title}</h3>
              {displaySubtitle && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{displaySubtitle}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              aria-label="بستن"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5">{children}</div>

          {/* Optional Footer */}
          {footer && (
            <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 flex items-center justify-end gap-2">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DetailItem({
  label,
  value,
  icon,
  badge,
  mono = false,
  className = '',
}: {
  label: string;
  value?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-start justify-between py-2.5 border-b border-slate-100 dark:border-slate-800 text-xs ${className}`}>
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
        {icon && <span className="text-slate-400">{icon}</span>}
        <span>{label}</span>
      </div>
      <div className={`font-medium text-slate-800 dark:text-slate-200 text-left ${mono ? 'font-mono' : ''}`}>
        {badge || value || '—'}
      </div>
    </div>
  );
}
