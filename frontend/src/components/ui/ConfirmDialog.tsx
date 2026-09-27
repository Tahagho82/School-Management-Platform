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
      bg: 'bg-[#FDF2F2] text-[#B85C5C]',
      icon: <AlertTriangle className="w-6 h-6" />,
      btnVariant: 'destructive' as const,
    },
    warning: {
      bg: 'bg-[#FDF8ED] text-[#C89B52]',
      icon: <AlertCircle className="w-6 h-6" />,
      btnVariant: 'primary' as const,
    },
    primary: {
      bg: 'bg-brand-50 text-brand-700',
      icon: <Info className="w-6 h-6" />,
      btnVariant: 'primary' as const,
    },
  }[variant];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#14251E]/50 backdrop-blur-xs animate-fade-in">
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-nature-lg border border-[#DDE4DC] p-4 sm:p-6 space-y-4 transform transition-all text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className={`p-2.5 rounded-xl ${iconConfig.bg} shrink-0 mt-0.5`}>
            {iconConfig.icon}
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-base font-bold text-[#26332C]">{title}</h3>
            <p className="text-xs text-[#46534B] leading-relaxed">{description || message}</p>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-1 text-[#7C877F] hover:text-[#26332C] rounded-lg transition shrink-0 cursor-pointer"
            aria-label="انصراف"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {warningNote && (
          <div className="p-3 bg-[#FDF8ED] border border-[#F0E4C8] rounded-xl text-xs text-[#856128] leading-relaxed flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#C89B52] shrink-0 mt-0.5" />
            <span>{warningNote}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-3 border-t border-[#DDE4DC]">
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
