'use client';

import React from 'react';
import { useAuth } from '../../lib/auth-context';
import {
  LayoutDashboard,
  Building2,
  Users,
  CheckSquare,
  GraduationCap,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  Clock,
  Layers,
  FileCheck,
  ShieldAlert,
  TrendingUp,
  Calendar,
  CalendarDays,
  UserCheck,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ activeTab, setActiveTab, isMobileOpen = false, onCloseMobile }: SidebarProps) {
  const { role } = useAuth();

  const getMenuItems = () => {
    switch (role) {
      case 'SUPER_ADMIN':
        return [
          { id: 'overview', label: 'داشبورد کلان', icon: LayoutDashboard },
          { id: 'analytics', label: 'تحلیل کلان سامانه', icon: TrendingUp },
          { id: 'calendar', label: 'تقویم سراسری', icon: Calendar },
          { id: 'schools', label: 'مدیریت مدارس', icon: Building2 },
          { id: 'users', label: 'مدیریت کاربران', icon: Users },
          { id: 'audit-logs', label: 'لاگ‌های امنیتی و رویدادها', icon: ShieldAlert },
          { id: 'exams', label: 'آزمون‌های سراسری', icon: FileCheck },
          { id: 'tasks', label: 'تسک‌های سراسری', icon: CheckSquare },
        ];
      case 'SCHOOL_ADMIN':
        return [
          { id: 'overview', label: 'نمای کلی مدرسه', icon: LayoutDashboard },
          { id: 'academic-years', label: 'سال تحصیلی و ساختار آموزشی', icon: GraduationCap },
          { id: 'analytics', label: 'تحلیل آموزشی مدرسه', icon: TrendingUp },
          { id: 'schedules', label: 'برنامه هفتگی و کلاسی', icon: CalendarDays },
          { id: 'calendar', label: 'تقویم آموزشی', icon: Calendar },
          { id: 'attendance', label: 'مدیریت حضور و غیاب', icon: UserCheck },
          { id: 'lms', label: 'فضای یادگیری (LMS)', icon: BookOpen },
          { id: 'classes', label: 'کلاس‌های درس', icon: Layers },
          { id: 'courses', label: 'مدیریت دروس', icon: BookOpen },
          { id: 'staff', label: 'کادر و دانش‌آموزان', icon: Users },
          { id: 'parents', label: 'مدیریت اولیا', icon: Users },
          { id: 'exams', label: 'آزمون‌های مدرسه', icon: FileCheck },
          { id: 'tasks', label: 'تخصیص تسک', icon: CheckSquare },
          { id: 'reports', label: 'گزارش کارهای مدرسه', icon: FileSpreadsheet },
        ];
      case 'VICE_PRINCIPAL':
        return [
          { id: 'overview', label: 'داشبورد معاونت', icon: LayoutDashboard },
          { id: 'academic-years', label: 'سال تحصیلی و ساختار آموزشی', icon: GraduationCap },
          { id: 'analytics', label: 'تحلیل آموزشی مدرسه', icon: TrendingUp },
          { id: 'schedules', label: 'برنامه هفتگی و کلاسی', icon: CalendarDays },
          { id: 'calendar', label: 'تقویم آموزشی', icon: Calendar },
          { id: 'attendance', label: 'نظارت بر حضور و غیاب', icon: UserCheck },
          { id: 'lms', label: 'فضای یادگیری (LMS)', icon: BookOpen },
          { id: 'classes', label: 'مشاهده کلاس‌ها', icon: Layers },
          { id: 'courses', label: 'مشاهده دروس', icon: BookOpen },
          { id: 'staff', label: 'نظارت بر کادر و دانش‌آموزان', icon: Users },
          { id: 'parents', label: 'مدیریت اولیا', icon: Users },
          { id: 'exams', label: 'آزمون‌های آموزشی', icon: FileCheck },
          { id: 'tasks', label: 'کارتابل تسک‌ها', icon: CheckSquare },
        ];
      case 'TEACHER':
        return [
          { id: 'overview', label: 'میز کار دبیر', icon: LayoutDashboard },
          { id: 'lms', label: 'فضای یادگیری و دوره‌ها (LMS)', icon: BookOpen },
          { id: 'analytics', label: 'تحلیل عملکرد و ارزیابی', icon: TrendingUp },
          { id: 'schedules', label: 'برنامه هفتگی تدریس', icon: CalendarDays },
          { id: 'calendar', label: 'تقویم آموزشی', icon: Calendar },
          { id: 'attendance', label: 'ثبت حضور و غیاب', icon: UserCheck },
          { id: 'classes', label: 'کلاس‌ها و دانش‌آموزان', icon: Layers },
          { id: 'assignments', label: 'تکالیف و تصحیح', icon: BookOpen },
          { id: 'exams', label: 'مدیریت آزمون و تصحیح', icon: FileCheck },
          { id: 'tasks', label: 'تسک‌های آموزشی', icon: CheckSquare },
        ];
      case 'COUNSELOR':
        return [
          { id: 'overview', label: 'میز کار مشاور', icon: LayoutDashboard },
          { id: 'analytics', label: 'تحلیل و پایش دانش‌آموزان', icon: TrendingUp },
          { id: 'calendar', label: 'تقویم آموزشی و مشاوره‌ای', icon: Calendar },
          { id: 'attendance', label: 'پایش حضور دانش‌آموزان', icon: UserCheck },
          { id: 'students', label: 'دانش‌آموزان من', icon: GraduationCap },
          { id: 'study-plans', label: 'برنامه‌ریزی مطالعاتی', icon: CalendarCheck },
          { id: 'work-reports', label: 'بررسی گزارش کارها', icon: FileSpreadsheet },
          { id: 'exams', label: 'نتایج آزمون‌ها', icon: FileCheck },
          { id: 'tasks', label: 'تسک‌ها', icon: CheckSquare },
        ];
      case 'STUDENT':
        return [
          { id: 'overview', label: 'داشبورد من', icon: LayoutDashboard },
          { id: 'lms', label: 'دوره‌های آموزشی (LMS)', icon: BookOpen },
          { id: 'analytics', label: 'کارنامه و تحلیل پیشرفت', icon: TrendingUp },
          { id: 'timetable', label: 'برنامه هفتگی کلاس', icon: CalendarDays },
          { id: 'calendar', label: 'تقویم آموزشی و رویدادها', icon: Calendar },
          { id: 'attendance', label: 'گزارش حضور و غیاب من', icon: UserCheck },
          { id: 'schedule', label: 'برنامه مطالعاتی امروز', icon: CalendarCheck },
          { id: 'exams', label: 'آزمون‌های من', icon: FileCheck },
          { id: 'assignments', label: 'تکالیف درسی', icon: BookOpen },
          { id: 'work-reports', label: 'ثبت سریع گزارش کار', icon: Clock },
          { id: 'tasks', label: 'تسک‌های فردی', icon: CheckSquare },
        ];
      case 'PARENT':
        return [
          { id: 'overview', label: 'نمای کلی فرزند', icon: LayoutDashboard },
          { id: 'lms', label: 'فضای یادگیری فرزند (LMS)', icon: BookOpen },
          { id: 'analytics', label: 'تحلیل پیشرفت تحصیلی', icon: TrendingUp },
          { id: 'timetable', label: 'برنامه هفتگی کلاس فرزند', icon: CalendarDays },
          { id: 'calendar', label: 'تقویم آموزشی', icon: Calendar },
          { id: 'attendance', label: 'حضور و غیاب فرزند', icon: UserCheck },
          { id: 'study-plan', label: 'برنامه مطالعاتی', icon: CalendarCheck },
          { id: 'assignments', label: 'تکالیف درسی', icon: BookOpen },
          { id: 'exams', label: 'آزمون‌ها و نمرات', icon: FileCheck },
          { id: 'work-reports', label: 'گزارش کارهای ثبت‌شده', icon: Clock },
        ];
      default:
        return [{ id: 'overview', label: 'داشبورد', icon: LayoutDashboard }];
    }
  };

  const items = getMenuItems();

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed md:sticky inset-y-0 right-0 top-[57px] sm:top-[65px] z-40 md:z-20
          w-64 bg-white border-l border-slate-200/80 p-4 shrink-0 flex flex-col justify-between
          h-[calc(100vh-57px)] sm:h-[calc(100vh-65px)] overflow-y-auto self-start
          transition-transform duration-300 ease-in-out
          ${isMobileOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full md:translate-x-0'}
        `}
      >
        <div className="space-y-1">
          <div className="sticky top-0 bg-white/95 backdrop-blur-xs z-10 px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
            بخش‌های سامانه
          </div>
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                    : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 p-3 bg-gradient-to-br from-slate-50 to-blue-50/40 rounded-xl border border-slate-200/60 text-xs text-slate-500 space-y-1 shrink-0">
          <div className="font-bold text-slate-700 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
            نسخه v1.1 هوشمند مدارس
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            هسته یکپارچه ساختار دروس، آزمون‌ها، تکالیف درسی و پایش پیشرفت.
          </p>
        </div>
      </aside>
    </>
  );
}
