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
    success: 'bg-[#F0F7F2] text-[#2C533A] border-[#C5D9CC]',
    warning: 'bg-[#FDF8ED] text-[#856128] border-[#F0E4C8]',
    danger: 'bg-[#FDF2F2] text-[#8E3B3B] border-[#F2D7D7]',
    info: 'bg-[#F0F6F9] text-[#345363] border-[#CADCE6]',
    brand: 'bg-brand-50 text-brand-800 border-brand-200',
    neutral: 'bg-[#EEF2EA] text-[#46534B] border-[#DDE4DC]',
  }[resolvedVariant];

  const dotColors = {
    success: 'bg-[#4F8A63]',
    warning: 'bg-[#C89B52]',
    danger: 'bg-[#B85C5C]',
    info: 'bg-[#668FA3]',
    brand: 'bg-brand-600',
    neutral: 'bg-[#7C877F]',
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
