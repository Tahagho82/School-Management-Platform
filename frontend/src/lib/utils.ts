import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Role, TaskStatus, TaskPriority, WorkReportStatus, AssignmentStatus } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function translateRole(role?: Role): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'مدیر ارشد سامانه';
    case 'SCHOOL_ADMIN':
      return 'مدیر مدرسه';
    case 'VICE_PRINCIPAL':
      return 'معاون مدرسه';
    case 'TEACHER':
      return 'دبیر / معلم';
    case 'COUNSELOR':
      return 'مشاور تحصیلی';
    case 'STUDENT':
      return 'دانش‌آموز';
    case 'PARENT':
      return 'اولیا / سرپرست';
    default:
      return role || 'کاربر';
  }
}

export function translateRelationship(rel?: string): string {
  switch (rel) {
    case 'FATHER':
      return 'پدر';
    case 'MOTHER':
      return 'مادر';
    case 'GUARDIAN':
      return 'سرپرست قانونی';
    default:
      return 'سایر';
  }
}

export function translateTaskStatus(status: TaskStatus): { text: string; bg: string; textCol: string } {
  switch (status) {
    case 'TODO':
      return { text: 'در انتظار انجام', bg: 'bg-amber-50', textCol: 'text-amber-700' };
    case 'IN_PROGRESS':
      return { text: 'در حال انجام', bg: 'bg-blue-50', textCol: 'text-blue-700' };
    case 'COMPLETED':
      return { text: 'تکمیل شده', bg: 'bg-emerald-50', textCol: 'text-emerald-700' };
    case 'OVERDUE':
      return { text: 'معوق و دارای تاخیر', bg: 'bg-rose-50', textCol: 'text-rose-700' };
    case 'CANCELLED':
      return { text: 'لغو شده', bg: 'bg-gray-100', textCol: 'text-gray-600' };
    default:
      return { text: status, bg: 'bg-gray-50', textCol: 'text-gray-700' };
  }
}

export function translatePriority(priority: TaskPriority): { text: string; bg: string; textCol: string } {
  switch (priority) {
    case 'LOW':
      return { text: 'پایین', bg: 'bg-slate-100', textCol: 'text-slate-600' };
    case 'MEDIUM':
      return { text: 'متوسط', bg: 'bg-sky-50', textCol: 'text-sky-700' };
    case 'HIGH':
      return { text: 'بالا', bg: 'bg-orange-50', textCol: 'text-orange-700' };
    case 'URGENT':
      return { text: 'فوری و حیاتی', bg: 'bg-rose-50', textCol: 'text-rose-700' };
    default:
      return { text: priority, bg: 'bg-gray-50', textCol: 'text-gray-700' };
  }
}

export function translateWorkReportStatus(status: WorkReportStatus): { text: string; bg: string; textCol: string } {
  switch (status) {
    case 'DONE':
      return { text: 'انجام شده', bg: 'bg-emerald-50', textCol: 'text-emerald-700' };
    case 'PARTIAL':
      return { text: 'نیمه‌کاره', bg: 'bg-amber-50', textCol: 'text-amber-700' };
    case 'PLANNED':
      return { text: 'برنامه‌ریزی شده', bg: 'bg-blue-50', textCol: 'text-blue-700' };
    case 'MISSED':
      return { text: 'انجام‌نشده', bg: 'bg-rose-50', textCol: 'text-rose-700' };
    default:
      return { text: status, bg: 'bg-gray-50', textCol: 'text-gray-700' };
  }
}

export function translateAssignmentStatus(status: AssignmentStatus): { text: string; bg: string; textCol: string } {
  switch (status) {
    case 'SUBMITTED':
      return { text: 'تحویل داده شده', bg: 'bg-blue-50', textCol: 'text-blue-700' };
    case 'LATE':
      return { text: 'تحویل با تاخیر', bg: 'bg-orange-50', textCol: 'text-orange-700' };
    case 'REVIEWED':
      return { text: 'بررسی شده توسط دبیر', bg: 'bg-indigo-50', textCol: 'text-indigo-700' };
    case 'GRADED':
      return { text: 'نمره‌دهی شده', bg: 'bg-emerald-50', textCol: 'text-emerald-700' };
    case 'RETURNED':
      return { text: 'بازخورد داده شده', bg: 'bg-purple-50', textCol: 'text-purple-700' };
    case 'PENDING':
    default:
      return { text: 'در انتظار ارسال', bg: 'bg-amber-50', textCol: 'text-amber-700' };
  }
}

export function getPersianDayName(dayOfWeek: number): string {
  const days = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
  return days[dayOfWeek] ?? `روز ${dayOfWeek}`;
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

export function translateDayOfWeek(day: string): string {
  switch (day) {
    case 'SATURDAY': return 'شنبه';
    case 'SUNDAY': return 'یکشنبه';
    case 'MONDAY': return 'دوشنبه';
    case 'TUESDAY': return 'سه‌شنبه';
    case 'WEDNESDAY': return 'چهارشنبه';
    case 'THURSDAY': return 'پنج‌شنبه';
    case 'FRIDAY': return 'جمعه';
    default: return day;
  }
}

export function translateAttendanceStatus(status: string): { text: string; bg: string; textCol: string; border: string } {
  switch (status) {
    case 'PRESENT':
      return { text: 'حاضر', bg: 'bg-emerald-50', textCol: 'text-emerald-700', border: 'border-emerald-200' };
    case 'ABSENT':
      return { text: 'غایب', bg: 'bg-rose-50', textCol: 'text-rose-700', border: 'border-rose-200' };
    case 'LATE':
      return { text: 'تأخیر', bg: 'bg-amber-50', textCol: 'text-amber-700', border: 'border-amber-200' };
    case 'EXCUSED':
      return { text: 'موجه', bg: 'bg-blue-50', textCol: 'text-blue-700', border: 'border-blue-200' };
    default:
      return { text: status, bg: 'bg-slate-50', textCol: 'text-slate-700', border: 'border-slate-200' };
  }
}

