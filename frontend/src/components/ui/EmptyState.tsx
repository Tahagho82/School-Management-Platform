'use client';

import React from 'react';
import { Inbox, SearchX, Plus, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../../lib/utils';

export interface EmptyStateProps {
  type?: 'no_data' | 'no_results';
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  actionIcon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  type = 'no_data',
  icon,
  title,
  description,
  actionText,
  onAction,
  actionIcon,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  const defaultIcon =
    type === 'no_results' ? (
      <SearchX className={compact ? "w-6 h-6 text-slate-400" : "w-10 h-10 text-slate-400"} />
    ) : (
      <Inbox className={compact ? "w-6 h-6 text-slate-400" : "w-10 h-10 text-slate-400"} />
    );

  const defaultActionIcon =
    type === 'no_results' ? (
      <RefreshCw className="w-4 h-4" />
    ) : (
      <Plus className="w-4 h-4" />
    );

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-dashed border-slate-300/80 text-center flex flex-col items-center justify-center gap-3',
        compact ? 'p-4 my-2' : 'p-8 my-4',
        className,
      )}
    >
      <div className={cn(
        'rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center justify-center text-slate-400',
        compact ? 'w-10 h-10' : 'w-16 h-16'
      )}>
        {icon || defaultIcon}
      </div>

      <div className="space-y-1 max-w-sm">
        <h4 className={cn('font-bold text-slate-800', compact ? 'text-xs' : 'text-sm')}>{title}</h4>
        {description && <p className={cn('text-slate-500 leading-relaxed', compact ? 'text-[11px]' : 'text-xs')}>{description}</p>}
      </div>

      {action ? (
        <div className="pt-2">{action}</div>
      ) : actionText && onAction ? (
        <div className="pt-2">
          <Button
            size="sm"
            variant={type === 'no_results' ? 'outline' : 'primary'}
            icon={actionIcon || defaultActionIcon}
            onClick={onAction}
          >
            {actionText}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
