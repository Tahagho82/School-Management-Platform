'use client';

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/utils';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'خطا در دریافت اطلاعات',
  message = 'ارتباط با سرور برقرار نشد یا دسترسی غیرمجاز است. لطفاً مجدداً تلاش کنید.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        'bg-rose-50/60 rounded-2xl border border-rose-200/80 p-8 text-center flex flex-col items-center justify-center gap-3 my-4',
        className,
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-rose-100/80 border border-rose-200 text-rose-600 flex items-center justify-center">
        <AlertCircle className="w-7 h-7" />
      </div>

      <div className="space-y-1 max-w-md">
        <h4 className="font-bold text-sm text-rose-900">{title}</h4>
        <p className="text-xs text-rose-700/90 leading-relaxed">{message}</p>
      </div>

      {onRetry && (
        <div className="pt-2">
          <Button
            size="sm"
            variant="outline"
            className="border-rose-300 text-rose-800 hover:bg-rose-100/50"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={onRetry}
          >
            تلاش مجدد
          </Button>
        </div>
      )}
    </div>
  );
}
