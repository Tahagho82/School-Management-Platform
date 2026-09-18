'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export type StatusBadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'brand';

export interface StatusBadgeProps {
  status?: string | boolean | null;
  label?: string;
  variant?: StatusBadgeVariant;
  size?: 'sm' | 'md';
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  label,
  variant,
  size = 'md',
  showDot = true,
  className,
}: StatusBadgeProps) {
  let resolvedVariant: StatusBadgeVariant = variant || 'neutral';
  let resolvedLabel = label || '';

  if (!label && typeof status === 'string') {
    const upper = status.toUpperCase();
    switch (upper) {
      // User / School Active
      case 'ACTIVE':
      case 'TRUE':
        resolvedVariant = variant || 'success';
        resolvedLabel = 'فعال';
        break;
      case 'INACTIVE':
      case 'FALSE':
        resolvedVariant = variant || 'neutral';
        resolvedLabel = 'غیرفعال';
        break;
      case 'SUSPENDED':
        resolvedVariant = variant || 'danger';
        resolvedLabel = 'معلق';
        break;

      // Exam Status
      case 'DRAFT':
        resolvedVariant = variant || 'neutral';
        resolvedLabel = 'پیش‌نویس';
        break;
      case 'SCHEDULED':
        resolvedVariant = variant || 'info';
        resolvedLabel = 'زمان‌بندی‌شده';
        break;
      case 'COMPLETED':
        resolvedVariant = variant || 'brand';
        resolvedLabel = 'پایان‌یافته';
        break;
      case 'CANCELLED':
        resolvedVariant = variant || 'danger';
        resolvedLabel = 'لغوشده';
        break;

      // Task Status
      case 'TODO':
        resolvedVariant = variant || 'warning';
        resolvedLabel = 'در انتظار انجام';
        break;
      case 'IN_PROGRESS':
        resolvedVariant = variant || 'info';
        resolvedLabel = 'در حال انجام';
        break;
      case 'OVERDUE':
        resolvedVariant = variant || 'danger';
        resolvedLabel = 'دارای تاخیر';
        break;

      // Priority
      case 'LOW':
        resolvedVariant = variant || 'neutral';
        resolvedLabel = 'اولویت پایین';
        break;
      case 'MEDIUM':
        resolvedVariant = variant || 'info';
        resolvedLabel = 'اولویت متوسط';
        break;
      case 'HIGH':
        resolvedVariant = variant || 'warning';
        resolvedLabel = 'اولویت بالا';
        break;
      case 'URGENT':
        resolvedVariant = variant || 'danger';
        resolvedLabel = 'فوری و اضطراری';
        break;

      // Assignment / Submission Status
      case 'PENDING':
        resolvedVariant = variant || 'warning';
        resolvedLabel = 'در انتظار ارسال';
        break;
      case 'SUBMITTED':
        resolvedVariant = variant || 'info';
        resolvedLabel = 'تحویل داده شده';
        break;
      case 'LATE':
        resolvedVariant = variant || 'warning';
        resolvedLabel = 'تحویل با تاخیر';
        break;
      case 'REVIEWED':
        resolvedVariant = variant || 'brand';
        resolvedLabel = 'بررسی‌شده';
        break;
      case 'GRADED':
        resolvedVariant = variant || 'success';
        resolvedLabel = 'نمره‌دهی‌شده';
        break;
      case 'RETURNED':
        resolvedVariant = variant || 'neutral';
        resolvedLabel = 'بازخورد داده‌شده';
        break;
      case 'ARCHIVED':
        resolvedVariant = variant || 'neutral';
        resolvedLabel = 'بایگانی‌شده';
        break;

      // Roles
      case 'SUPER_ADMIN':
        resolvedVariant = variant || 'danger';
        resolvedLabel = 'مدیر ارشد سامانه';
        break;
      case 'SCHOOL_ADMIN':
        resolvedVariant = variant || 'brand';
        resolvedLabel = 'مدیر مدرسه';
        break;
      case 'VICE_PRINCIPAL':
        resolvedVariant = variant || 'info';
        resolvedLabel = 'معاون مدرسه';
        break;
      case 'TEACHER':
        resolvedVariant = variant || 'success';
        resolvedLabel = 'دبیر / آموزگار';
        break;
      case 'COUNSELOR':
        resolvedVariant = variant || 'warning';
        resolvedLabel = 'مشاور تحصیلی';
        break;
      case 'STUDENT':
        resolvedVariant = variant || 'neutral';
        resolvedLabel = 'دانش‌آموز';
        break;

      default:
        resolvedLabel = status;
        resolvedVariant = variant || 'neutral';
    }
  } else if (typeof status === 'boolean') {
    resolvedVariant = status ? (variant || 'success') : (variant || 'neutral');
    resolvedLabel = label || (status ? 'فعال' : 'غیرفعال');
  }

  const variantStyles = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/80',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/80',
    info: 'bg-sky-50 text-sky-700 border-sky-200/80',
    brand: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200/80',
  }[resolvedVariant];

  const dotColors = {
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    info: 'bg-sky-500',
    brand: 'bg-indigo-500',
    neutral: 'bg-slate-400',
  }[resolvedVariant];

  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  }[size];

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full border shrink-0',
        variantStyles,
        sizeStyles,
        className,
      )}
    >
      {showDot && (
        <span className={cn('w-1.5 h-1.5 rounded-full shrink-0 animate-pulse', dotColors)} />
      )}
      <span>{resolvedLabel}</span>
    </span>
  );
}
