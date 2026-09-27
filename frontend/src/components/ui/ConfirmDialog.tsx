'use client';

import React, { useState } from 'react';
import { AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { Button } from './Button';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description?: string;
  message?: string;
  warningNote?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'destructive' | 'warning' | 'primary';
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  message,
  warningNote,
  confirmText = 'تایید و ادامه',
  cancelText = 'انصراف',
  variant = 'destructive',
}: ConfirmDialogProps) {
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    try {
      setLoading(true);
      await onConfirm();
      onClose();
    } catch {
      // handled by caller
    } finally {
      setLoading(false);
    }
  };

  const iconConfig = {
    destructive: {
      bg: 'bg-rose-100 text-rose-600',
      icon: <AlertTriangle className="w-6 h-6" />,
      btnVariant: 'destructive' as const,
    },
    warning: {
      bg: 'bg-amber-100 text-amber-600',
      icon: <AlertCircle className="w-6 h-6" />,
      btnVariant: 'primary' as const,
    },
    primary: {
      bg: 'bg-brand-100 text-brand-600',
      icon: <Info className="w-6 h-6" />,
      btnVariant: 'primary' as const,
    },
  }[variant];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 sm:p-6 space-y-4 transform transition-all text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className={`p-2.5 rounded-xl ${iconConfig.bg} shrink-0 mt-0.5`}>
            {iconConfig.icon}
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{description || message}</p>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition shrink-0"
            aria-label="انصراف"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {warningNote && (
          <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-xs text-amber-800 leading-relaxed flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{warningNote}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-3 border-t border-slate-100">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {cancelText}
          </Button>
          <Button
            variant={iconConfig.btnVariant}
            size="sm"
            onClick={handleConfirm}
            isLoading={loading}
            className="w-full sm:w-auto"
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
