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

export const PERSIAN_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const PERSIAN_DAY_NAMES = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
] as const;

export function jalaliToGregorian(jy: number, jm: number, jd: number): [number, number, number] {
  let gy = jy <= 979 ? 621 : 1600;
  jy -= jy <= 979 ? 0 : 979;
  let days =
    365 * jy +
    Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  gy += 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  gy += Math.floor((days - 1) / 365);
  if (days > 365) days = (days - 1) % 365;
  let gd = days + 1;
  const sal_a = [
    0,
    31,
    (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  let gm = 0;
  for (gm = 0; gm < 13; gm++) {
    const v = sal_a[gm];
    if (gd <= v) break;
    gd -= v;
  }
  return [gy, gm, gd];
}

export function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  gy -= gy <= 1600 ? 621 : 1600;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    g_d_m[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  jy += Math.floor((days - 1) / 365);
  if (days > 365) days = (days - 1) % 365;
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

export function isJalaliLeap(jy: number): boolean {
  const [gy, gm, gd] = jalaliToGregorian(jy, 12, 30);
  const [jyear, jmonth, jday] = gregorianToJalali(gy, gm, gd);
  return jyear === jy && jmonth === 12 && jday === 30;
}

export function getJalaliMonthDays(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeap(jy) ? 30 : 29;
}

export function toPersianDigits(num: number | string): string {
  const farsiDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(num).replace(/[0-9]/g, (w) => farsiDigits[+w]);
}

export function toEnglishDigits(str: string): string {
  const persianNumbers = [/۰/g, /۱/g, /۲/g, /۳/g, /۴/g, /۵/g, /۶/g, /۷/g, /۸/g, /۹/g];
  const arabicNumbers = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
  let cleanStr = str;
  for (let i = 0; i < 10; i++) {
    cleanStr = cleanStr.replace(persianNumbers[i], String(i)).replace(arabicNumbers[i], String(i));
  }
  return cleanStr;
}

export function isoToPersianDate(isoString?: string): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const mm = String(jm).padStart(2, '0');
    const dd = String(jd).padStart(2, '0');
    return `${jy}/${mm}/${dd}`;
  } catch {
    return '';
  }
}

export function persianDateToIso(persianDate?: string): string {
  if (!persianDate) return '';
  const clean = toEnglishDigits(persianDate).trim();
  const parts = clean.split(/[-/.]/);
  if (parts.length !== 3) return '';
  const jy = parseInt(parts[0], 10);
  const jm = parseInt(parts[1], 10);
  const jd = parseInt(parts[2], 10);
  if (!jy || !jm || !jd || jm < 1 || jm > 12 || jd < 1 || jd > 31) return '';
  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
  const mm = String(gm).padStart(2, '0');
  const dd = String(gd).padStart(2, '0');
  return `${gy}-${mm}-${dd}`;
}

export function getPersianDayName(dayOfWeek: number): string {
  const days = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
  return days[dayOfWeek] ?? `روز ${dayOfWeek}`;
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const dateFormatted = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${dateFormatted} ساعت ${toPersianDigits(hours)}:${toPersianDigits(minutes)}`;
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

