'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import {
  X,
  GraduationCap,
  BookOpen,
  Layers,
  FileCheck,
  CheckSquare,
  Clock,
  CalendarCheck,
  Award,
  User,
  Shield,
  Phone,
  Mail,
  Calendar,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Eye,
  FileText,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BarChart3,
  UserCheck,
} from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { formatDate, translateAttendanceStatus } from '../../lib/utils';
import { EmptyState } from '../ui/EmptyState';

export interface Student360DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string | null;
}

export function Student360Drawer({ isOpen, onClose, studentId }: Student360DrawerProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'academic' | 'assignments_exams' | 'study_reports' | 'timeline' | 'analytics' | 'attendance'
  >('overview');

  // Timeline pagination state
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
  const [timelinePage, setTimelinePage] = useState(1);
  const [timelinePagination, setTimelinePagination] = useState<any>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Phase 9.3 Analytics state
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [coursesAnalytics, setCoursesAnalytics] = useState<any[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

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

  const fetchAnalytics = async () => {
    if (!studentId) return;
    setAnalyticsLoading(true);
    try {
      const [overall, courses] = await Promise.all([
        api.get<any>(`/analytics/students/${studentId}`).catch(() => null),
        api.get<any[]>(`/analytics/students/${studentId}/courses`).catch(() => []),
      ]);
      setAnalyticsData(overall);
      setCoursesAnalytics(courses);
    } catch (err) {
      console.error('Failed to load student analytics:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchProfile = async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<any>(`/students/${studentId}/profile`);
      setData(res);
      setTimelineEvents(res.timeline?.items || []);
      setTimelinePage(1);
      fetchAnalytics();
    } catch (err: any) {
      setError(err.message || 'خطا در بارگذاری پرونده جامع دانش‌آموز');
    } finally {
      setLoading(false);
    }
  };

  const fetchTimelinePage = async (page: number) => {
    if (!studentId) return;
    setTimelineLoading(true);
    try {
      const res = await api.get<any>(`/students/${studentId}/timeline?page=${page}&limit=10`);
      setTimelineEvents(res.items || []);
      setTimelinePagination(res.pagination || null);
      setTimelinePage(page);
    } catch (err: any) {
      console.error('Failed to load timeline page:', err);
    } finally {
      setTimelineLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && studentId) {
      fetchProfile();
      setActiveTab('overview');
    } else {
      setData(null);
      setError(null);
      setAnalyticsData(null);
      setCoursesAnalytics([]);
    }
  }, [isOpen, studentId]);

  useEffect(() => {
    if (activeTab === 'timeline' && studentId) {
      fetchTimelinePage(timelinePage);
    }
    if (activeTab === 'analytics' && studentId && !analyticsData) {
      fetchAnalytics();
    }
  }, [activeTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" dir="rtl">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 left-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen max-w-4xl bg-slate-50 dark:bg-slate-900 shadow-2xl border-r border-slate-200 dark:border-slate-800 flex flex-col transform transition ease-in-out duration-300 animate-in slide-in-from-left">
          {/* Header Bar */}
          <div className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-700 to-brand-500 flex items-center justify-center text-white font-black text-sm shadow-md shadow-brand-900/20">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    پرونده جامع تحصیلی و آموزشی (Student 360)
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-brand-50 text-brand-800 dark:bg-brand-950/50 dark:text-brand-300 border border-brand-200/50">
                    دید ۳۶۰ درجه
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  نمای یکپارچه عملکرد، سوابق کلاسی، تکالیف، آزمون‌ها و رویدادهای آموزشی دانش‌آموز
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={fetchProfile}
                disabled={loading}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                title="تازه‌سازی پرونده"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                title="بستن"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {loading ? (
              <div className="py-24 flex flex-col items-center justify-center gap-3">
                <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs text-slate-500 font-medium">در حال واکشی و تجمیع پرونده جامع دانش‌آموز...</p>
              </div>
            ) : error ? (
              <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <h4 className="font-bold text-sm">خطا در بارگذاری اطلاعات</h4>
                  <p className="text-xs text-rose-700">{error}</p>
                  <Button size="sm" variant="secondary" onClick={fetchProfile}>
                    تلاش مجدد
                  </Button>
                </div>
              </div>
            ) : data ? (
              <>
                {/* Identity Hero Card */}
                <div className="p-5 bg-gradient-to-br from-[#14251E] via-[#1B3028] to-[#244234] rounded-3xl text-white shadow-xl relative overflow-hidden border border-[#2B4C3C]">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

                  <div className="relative z-1 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white text-2xl font-black shrink-0 shadow-inner">
                        {data.identity.firstName?.[0]}
                        {data.identity.lastName?.[0]}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-xl font-black tracking-tight">{data.identity.fullName}</h2>
                          <StatusBadge
                            status={data.identity.isActive ? 'ACTIVE' : 'INACTIVE'}
                            size="sm"
                          />
                          {data.identity.studentNumber && (
                            <span className="px-2 py-0.5 rounded-lg bg-white/10 text-brand-200 text-[11px] font-mono">
                              ش.د: {data.identity.studentNumber}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
                          <span>پایه {data.identity.gradeLevel}</span>
                          {data.identity.major && <span>• رشته {data.identity.major}</span>}
                          {data.identity.school && (
                            <span>• {data.identity.school.name} ({data.identity.school.code})</span>
                          )}
                        </p>

                        <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1 flex-wrap">
                          <span>نام کاربری: <strong className="text-white font-mono">{data.identity.username}</strong></span>
                          {data.identity.nationalCode && (
                            <span>کد ملی: <strong className="text-white font-mono">{data.identity.nationalCode}</strong></span>
                          )}
                          {data.identity.phone && (
                            <span>تماس: <strong className="text-white font-mono">{data.identity.phone}</strong></span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Counselor & Academic Badges */}
                    <div className="flex flex-col gap-2 shrink-0 self-start md:self-center">
                      {data.identity.counselor ? (
                        <div className="px-3 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-right">
                          <span className="text-[10px] text-brand-300 block font-semibold">مشاور تحصیلی منتسب</span>
                          <span className="text-xs font-bold text-white block">{data.identity.counselor.name}</span>
                          <span className="text-[10px] text-slate-300 block">{data.identity.counselor.specialization || 'هدایت تحصیلی'}</span>
                        </div>
                      ) : (
                        <div className="px-3 py-2 rounded-2xl bg-white/5 border border-white/10 text-right">
                          <span className="text-[10px] text-slate-400 block font-semibold">مشاور تحصیلی</span>
                          <span className="text-xs text-slate-400">ثبت نشده</span>
                        </div>
                      )}

                      {data.academic.currentClass && (
                        <div className="px-3 py-1.5 rounded-xl bg-brand-500/20 border border-brand-400/30 text-brand-200 text-xs text-center font-bold">
                          کلاس جاری: {data.academic.currentClass.name}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* KPI Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                    <span className="text-[11px] text-slate-500 block mb-1">معدل آزمون‌ها</span>
                    <span className="text-lg font-black text-brand-600 block">
                      {data.exams.averageScore !== null ? `${data.exams.averageScore}` : '—'}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">از ۲۰ نمره</span>
                  </div>

                  <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                    <span className="text-[11px] text-slate-500 block mb-1">تکالیف ارسالی</span>
                    <span className="text-lg font-black text-brand-700 dark:text-brand-400 block">
                      {data.assignments.submitted} / {data.assignments.total}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {data.assignments.pending} در انتظار
                    </span>
                  </div>

                  <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                    <span className="text-[11px] text-slate-500 block mb-1">تحقق برنامه مطالعاتی</span>
                    <span className="text-lg font-black text-emerald-600 block">
                      {data.studyPlans.completionRate}%
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {data.studyPlans.completedItems} از {data.studyPlans.totalItems} مبحث
                    </span>
                  </div>

                  <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                    <span className="text-[11px] text-slate-500 block mb-1">ساعت مطالعه کل</span>
                    <span className="text-lg font-black text-purple-600 block">
                      {data.workReports.totalStudyHours}h
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {data.workReports.totalReports} گزارش کار
                    </span>
                  </div>

                  <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                    <span className="text-[11px] text-slate-500 block mb-1">آزمون‌های تکمیل‌شده</span>
                    <span className="text-lg font-black text-brand-600 dark:text-brand-400 block">
                      {data.exams.completed} / {data.exams.assigned}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {data.exams.pending} آزمون باقیمانده
                    </span>
                  </div>

                  <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                    <span className="text-[11px] text-slate-500 block mb-1">تسک‌های باز</span>
                    <span className="text-lg font-black text-amber-600 block">
                      {data.tasks.todo + data.tasks.inProgress}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {data.tasks.overdue} تسک معوق
                    </span>
                  </div>
                </div>

                {/* Tabs Header */}
                <div className="flex border-b border-slate-200 dark:border-slate-800 gap-1.5 sm:gap-2 overflow-x-auto pb-px no-scrollbar">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === 'overview'
                        ? 'border-brand-600 text-brand-600 bg-white dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    خلاصه وضعیت
                  </button>

                  <button
                    onClick={() => setActiveTab('analytics')}
                    className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === 'analytics'
                        ? 'border-brand-600 text-brand-600 bg-white dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-brand-600" />
                    تحلیل و پایش آموزشی
                    {analyticsData?.attention?.status === 'NEEDS_ATTENTION' && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    )}
                  </button>

                  <button
                    onClick={() => setActiveTab('attendance')}
                    className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === 'attendance'
                        ? 'border-brand-600 text-brand-600 bg-white dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    حضور و غیاب و انضباط
                    {data?.attendance?.summary?.reviewRecommended && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    )}
                  </button>

                  <button
                    onClick={() => setActiveTab('assignments_exams')}
                    className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === 'assignments_exams'
                        ? 'border-brand-600 text-brand-600 bg-white dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    تکالیف و آزمون‌ها
                  </button>

                  <button
                    onClick={() => setActiveTab('study_reports')}
                    className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === 'study_reports'
                        ? 'border-brand-600 text-brand-600 bg-white dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <CalendarCheck className="w-3.5 h-3.5" />
                    برنامه‌ریزی و گزارش کار
                  </button>

                  <button
                    onClick={() => setActiveTab('academic')}
                    className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === 'academic'
                        ? 'border-brand-600 text-brand-600 bg-white dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    کلاس‌ها، دروس و دبیران ({data.academic.courses?.length || 0})
                  </button>

                  <button
                    onClick={() => setActiveTab('timeline')}
                    className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors border-b-2 flex items-center gap-2 whitespace-nowrap ${
                      activeTab === 'timeline'
                        ? 'border-brand-600 text-brand-600 bg-white dark:bg-slate-800'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    تایم‌لاین رویدادهای آموزشی ({data.timeline?.totalEvents || 0})
                  </button>
                </div>

                {/* Tab 1: Overview */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Educational Analytics Banner (Phase 9.3) */}
                    {analyticsData && (
                      <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
                        analyticsData.attention?.status === 'NEEDS_ATTENTION'
                          ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60'
                          : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60'
                      }`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            analyticsData.attention?.status === 'NEEDS_ATTENTION'
                              ? 'bg-rose-100 dark:bg-rose-900/50 text-rose-600'
                              : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600'
                          }`}>
                            {analyticsData.attention?.status === 'NEEDS_ATTENTION' ? (
                              <AlertTriangle className="w-5 h-5" />
                            ) : (
                              <CheckCircle2 className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-xs text-slate-800 dark:text-slate-100">
                                وضعیت پایش تحصیلی (قاعده‌محور):
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                                analyticsData.attention?.status === 'NEEDS_ATTENTION'
                                  ? 'bg-rose-200 text-rose-800 dark:bg-rose-900 dark:text-rose-200'
                                  : 'bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                              }`}>
                                {analyticsData.attention?.status === 'NEEDS_ATTENTION' ? 'نیازمند بررسی و پیگیری مشاور (قاعده‌محور)' : 'وضعیت عادی و مطلوب'}
                              </span>
                              {/* Trend badge */}
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1 border border-slate-200/60 dark:border-slate-700">
                                {analyticsData.trend?.status === 'IMPROVING' && <><span>روند صعودی</span><ArrowUpRight className="w-3 h-3 text-emerald-600" /></>}
                                {analyticsData.trend?.status === 'STABLE' && <><span>روند باثبات</span><Minus className="w-3 h-3 text-[#668FA3]" /></>}
                                {analyticsData.trend?.status === 'DECLINING' && <><span>روند کاهشی</span><ArrowDownRight className="w-3 h-3 text-rose-600" /></>}
                                {analyticsData.trend?.status === 'NO_DATA' && <span>داده ناکافی</span>}
                              </span>
                            </div>
                            {analyticsData.attention?.status === 'NEEDS_ATTENTION' && analyticsData.attention?.reasons?.length > 0 && (
                              <div className="text-[11px] text-rose-700 dark:text-rose-300 mt-1.5 space-y-1">
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-normal">
                                  قواعد فعال‌شده جهت بررسی بیشتر توسط مشاور:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {analyticsData.attention.reasons.map((r: string, idx: number) => (
                                    <span key={idx} className="bg-rose-100/80 dark:bg-rose-900/60 px-2 py-0.5 rounded text-[10px] font-medium">
                                      ⚠️ {r}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('analytics')}
                          className="text-xs font-bold px-3.5 py-2 bg-white dark:bg-slate-800 text-brand-600 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <span>مشاهده پرونده تحلیلی</span>
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Academic Core Summary */}
                      <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                            <Layers className="w-4 h-4 text-brand-600" />
                            اطلاعات پایه کلاس و سال تحصیلی
                          </h4>
                          {data.academic.currentClass && (
                            <StatusBadge status={data.academic.currentClass.status} size="sm" />
                          )}
                        </div>

                        {data.academic.currentClass ? (
                          <div className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/50">
                              <span className="text-slate-500">کلاس فعال:</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {data.academic.currentClass.name}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/50">
                              <span className="text-slate-500">پایه تحصیلی:</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {data.academic.currentClass.gradeLevel}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/50">
                              <span className="text-slate-500">سال تحصیلی:</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                                {data.academic.currentClass.academicYear}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/50">
                              <span className="text-slate-500">رشته تحصیلی:</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {data.academic.currentClass.major || '—'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5">
                              <span className="text-slate-500">تعداد دروس منتسب:</span>
                              <span className="font-bold text-brand-600">
                                {data.academic.courses.length} درس
                              </span>
                            </div>
                          </div>
                        ) : (
                          <EmptyState
                            title="ثبت‌نام کلاسی یافت نشد"
                            description="این دانش‌آموز هنوز در هیچ کلاس فعالی ثبت‌نام نشده است."
                            compact
                          />
                        )}
                      </div>

                      {/* Recent Highlights */}
                      <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                        <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-500" />
                          آخرین عملکردهای آموزشی
                        </h4>

                        <div className="space-y-3 text-xs">
                          {/* Last exam */}
                          <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-400 block">آخرین آزمون</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                                {data.exams.recentResults?.[0]?.examTitle || 'هنوز در آزمونی شرکت نکرده'}
                              </span>
                            </div>
                            {data.exams.recentResults?.[0] && (
                              <span className="font-black text-sm text-brand-700 dark:text-brand-300">
                                {data.exams.recentResults[0].score} / {data.exams.recentResults[0].totalScore}
                              </span>
                            )}
                          </div>

                          {/* Last assignment */}
                          <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-400 block">آخرین تکلیف ارسالی</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                                {data.assignments.recentSubmissions?.[0]?.assignmentTitle || 'تکلیفی ارسال نشده'}
                              </span>
                            </div>
                            {data.assignments.recentSubmissions?.[0] && (
                              <StatusBadge
                                status={data.assignments.recentSubmissions[0].status}
                                size="sm"
                              />
                            )}
                          </div>

                          {/* Last study report */}
                          <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-slate-400 block">آخرین گزارش کار</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                                {data.workReports.recentReports?.[0]?.activity || 'گزارشی ثبت نشده'}
                              </span>
                            </div>
                            {data.workReports.recentReports?.[0] && (
                              <span className="font-bold text-purple-600">
                                {data.workReports.recentReports[0].durationMinutes} دقیقه
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Academic & Teachers */}
                {activeTab === 'academic' && (
                  <div className="space-y-6">
                    {/* Courses & Teachers Table */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                      <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-brand-600" />
                        دروس منتسب و دبیران آموزشی
                      </h4>

                      {data.academic.courses.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs min-w-[500px]">
                            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-700">
                              <tr>
                                <th className="p-3">نام درس</th>
                                <th className="p-3">کد درس</th>
                                <th className="p-3">دبیر مربوطه</th>
                                <th className="p-3">کلاس</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {data.academic.courses.map((c: any) => (
                                <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-750">
                                  <td className="p-3 font-bold text-slate-800 dark:text-slate-200">{c.name}</td>
                                  <td className="p-3 font-mono text-slate-400">{c.code}</td>
                                  <td className="p-3 text-slate-600 dark:text-slate-300 font-medium">
                                    {c.teacherName}
                                  </td>
                                  <td className="p-3 text-slate-500">{c.className}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <EmptyState
                          title="درسی یافت نشد"
                          description="هنوز درسی برای کلاس این دانش‌آموز ثبت نشده است."
                          compact
                        />
                      )}
                    </div>

                    {/* Teachers Directory */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                      <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                        <User className="w-4 h-4 text-brand-600" />
                        اسامی دبیران مرتبط با دانش‌آموز
                      </h4>

                      {data.academic.teachers.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {data.academic.teachers.map((t: any) => (
                            <div
                              key={t.id}
                              className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-700/70 flex items-center gap-3"
                            >
                              <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900/50 text-brand-800 dark:text-brand-300 flex items-center justify-center font-bold text-sm shrink-0">
                                {t.name?.[0]}
                              </div>
                              <div className="space-y-0.5 overflow-hidden">
                                <span className="font-bold text-xs text-slate-800 dark:text-slate-200 block truncate">
                                  {t.name}
                                </span>
                                <span className="text-[11px] text-slate-400 block truncate">
                                  {t.specialization}
                                </span>
                                <span className="text-[10px] text-brand-700 dark:text-brand-400 block font-medium">
                                  {t.courseName} ({t.className})
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState
                          title="دبیری یافت نشد"
                          description="دبیری برای این دانش‌آموز ثبت نشده است."
                          compact
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 3: Assignments & Exams */}
                {activeTab === 'assignments_exams' && (
                  <div className="space-y-6">
                    {/* Assignments Section */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-brand-600" />
                          وضعیت تکالیف درسی
                        </h4>
                        <span className="text-xs text-slate-500">
                          میانگین نمرات تکالیف:{' '}
                          <strong className="text-brand-600">
                            {data.assignments.averageScore !== null ? `${data.assignments.averageScore}` : '—'}
                          </strong>
                        </span>
                      </div>

                      {data.assignments.recentSubmissions.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs min-w-[500px]">
                            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-700">
                              <tr>
                                <th className="p-3">عنوان تکلیف</th>
                                <th className="p-3">درس</th>
                                <th className="p-3">نمره</th>
                                <th className="p-3">وضعیت</th>
                                <th className="p-3">تاریخ ارسال</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {data.assignments.recentSubmissions.map((s: any) => (
                                <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-750">
                                  <td className="p-3 font-bold text-slate-800 dark:text-slate-200">{s.assignmentTitle}</td>
                                  <td className="p-3 text-slate-500">{s.courseName}</td>
                                  <td className="p-3 font-bold text-brand-600">
                                    {s.score !== null && s.score !== undefined ? s.score : '—'}
                                  </td>
                                  <td className="p-3">
                                    <StatusBadge status={s.status} size="sm" />
                                  </td>
                                  <td className="p-3 text-slate-400 font-mono text-[11px]">
                                    {formatDate(s.submittedAt)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <EmptyState
                          title="تکلیفی یافت نشد"
                          description="هیچ ارسالی برای تکالیف این دانش‌آموز ثبت نشده است."
                          compact
                        />
                      )}
                    </div>

                    {/* Exams Section */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                          <FileCheck className="w-4 h-4 text-brand-600" />
                          نتایج آزمون‌های تحصیلی
                        </h4>
                        <span className="text-xs text-slate-500">
                          معدل کل آزمون‌ها:{' '}
                          <strong className="text-brand-700 dark:text-brand-300">
                            {data.exams.averageScore !== null ? `${data.exams.averageScore}` : '—'}
                          </strong>
                        </span>
                      </div>

                      {data.exams.recentResults.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs min-w-[500px]">
                            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-700">
                              <tr>
                                <th className="p-3">عنوان آزمون</th>
                                <th className="p-3">درس</th>
                                <th className="p-3">نمره کسب‌شده</th>
                                <th className="p-3">درصد</th>
                                <th className="p-3">وضعیت قبولی</th>
                                <th className="p-3">تاریخ آزمون</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {data.exams.recentResults.map((r: any) => (
                                <tr key={r.attemptId} className="hover:bg-slate-50/50 dark:hover:bg-slate-750">
                                  <td className="p-3 font-bold text-slate-800 dark:text-slate-200">{r.examTitle}</td>
                                  <td className="p-3 text-slate-500">{r.courseName}</td>
                                  <td className="p-3 font-black text-slate-900 dark:text-white">
                                    {r.score !== null ? `${r.score} / ${r.totalScore}` : 'در انتظار تصحیح'}
                                  </td>
                                  <td className="p-3 font-mono text-slate-600 dark:text-slate-300">
                                    {r.percentage !== null ? `${r.percentage}%` : '—'}
                                  </td>
                                  <td className="p-3">
                                    {r.isPassed !== null ? (
                                      r.isPassed ? (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                          قبول
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                          مردود
                                        </span>
                                      )
                                    ) : (
                                      <span className="text-slate-400">—</span>
                                    )}
                                  </td>
                                  <td className="p-3 text-slate-400 font-mono text-[11px]">
                                    {formatDate(r.submittedAt)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <EmptyState
                          title="آزمونی ثبت نشده است"
                          description="هنوز کارنامه‌ای برای این دانش‌آموز وجود ندارد."
                          compact
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 4: Study Plans & Reports */}
                {activeTab === 'study_reports' && (
                  <div className="space-y-6">
                    {/* Study Plan Status Strip */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                      <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                        <CalendarCheck className="w-4 h-4 text-emerald-600" />
                        تحقق برنامه‌های مطالعاتی ({data.studyPlans.activePlansCount} برنامه فعال)
                      </h4>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-800/40">
                          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 block font-semibold">تکمیل‌شده</span>
                          <span className="text-xl font-black text-emerald-900 dark:text-emerald-200 block mt-1">
                            {data.studyPlans.completedItems}
                          </span>
                        </div>
                        <div className="p-3 bg-[#EAF2F5] dark:bg-[#1C2C34]/40 rounded-xl border border-[#C4D9E2] dark:border-[#2C4452]">
                          <span className="text-[11px] text-[#3D697E] dark:text-[#A4C9D9] block font-semibold">در حال مطالعه</span>
                          <span className="text-xl font-black text-[#1D3B47] dark:text-[#E2EFF5] block mt-1">
                            {data.studyPlans.inProgressItems}
                          </span>
                        </div>
                        <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                          <span className="text-[11px] text-slate-600 dark:text-slate-400 block font-semibold">در انتظار انجام</span>
                          <span className="text-xl font-black text-slate-800 dark:text-slate-200 block mt-1">
                            {data.studyPlans.todoItems}
                          </span>
                        </div>
                        <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-100 dark:border-rose-800/40">
                          <span className="text-[11px] text-rose-700 dark:text-rose-400 block font-semibold">انجام‌نشده (Missed)</span>
                          <span className="text-xl font-black text-rose-900 dark:text-rose-200 block mt-1">
                            {data.studyPlans.missedItems}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Recent Work Reports */}
                    <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                          <Clock className="w-4 h-4 text-purple-600" />
                          آخرین گزارش کارهای ثبت‌شده
                        </h4>
                        <span className="text-xs text-slate-500">
                          مجموع زمان مطالعه:{' '}
                          <strong className="text-purple-600 font-bold">
                            {data.workReports.totalStudyHours} ساعت ({data.workReports.totalStudyMinutes} دقیقه)
                          </strong>
                        </span>
                      </div>

                      {data.workReports.recentReports.length > 0 ? (
                        <div className="space-y-2.5">
                          {data.workReports.recentReports.map((r: any) => (
                            <div
                              key={r.id}
                              className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-xs"
                            >
                              <div className="space-y-0.5">
                                <span className="font-bold text-slate-800 dark:text-slate-200 block">
                                  {r.activity}
                                </span>
                                <span className="text-[11px] text-slate-400 font-mono">
                                  {r.startTime} تا {r.endTime} • {formatDate(r.reportDate)}
                                </span>
                              </div>
                              <span className="px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-black text-xs font-mono">
                                {r.durationMinutes} دقیقه
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState
                          title="گزارش کاری ثبت نشده است"
                          description="دانش‌آموز هنوز هیچ گزارش کار مطالعاتی ثبت نکرده است."
                          compact
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 5: Academic Timeline */}
                {activeTab === 'timeline' && (
                  <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                        <Clock className="w-4 h-4 text-brand-600" />
                        تایم‌لاین رویدادهای آموزشی (Academic Timeline)
                      </h4>
                      <span className="text-xs text-slate-400 font-mono">
                        مجموع رویدادها: {timelinePagination?.total || data.timeline?.totalEvents || 0}
                      </span>
                    </div>

                    {timelineLoading ? (
                      <div className="py-12 flex flex-col items-center justify-center gap-2">
                        <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs text-slate-400">در حال بارگذاری تایم‌لاین...</span>
                      </div>
                    ) : timelineEvents.length > 0 ? (
                      <div className="relative border-r-2 border-slate-200 dark:border-slate-700 mr-3 space-y-6">
                        {timelineEvents.map((ev: any) => (
                          <div key={ev.id} className="relative pr-6 group">
                            {/* Dot */}
                            <div className="absolute -right-[7px] top-1.5 w-3 h-3 rounded-full bg-white dark:bg-slate-800 border-2 border-brand-600 group-hover:scale-125 transition-transform" />

                            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-700/70 space-y-1">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                                  {ev.title}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {formatDate(ev.timestamp)}
                                </span>
                              </div>

                              {ev.description && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {ev.description}
                                </p>
                              )}

                              {ev.metadata && (
                                <div className="pt-1 flex items-center gap-2 flex-wrap text-[10px] text-slate-400">
                                  {ev.metadata.score !== undefined && (
                                    <span className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 font-bold">
                                      نمره: {ev.metadata.score} {ev.metadata.totalScore ? `از ${ev.metadata.totalScore}` : ''}
                                    </span>
                                  )}
                                  {ev.metadata.durationMinutes !== undefined && (
                                    <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                                      مدت زمان: {ev.metadata.durationMinutes} دقیقه
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        title="هیچ رویدادی ثبت نشده است"
                        description="تایم‌لاین آموزشی این دانش‌آموز هنوز خالی است."
                        compact
                      />
                    )}

                    {/* Pagination for Timeline */}
                    {timelinePagination && timelinePagination.totalPages > 1 && (
                      <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={timelinePage <= 1 || timelineLoading}
                          onClick={() => fetchTimelinePage(timelinePage - 1)}
                        >
                          <ChevronRight className="w-4 h-4 ml-1" />
                          صفحه قبل
                        </Button>

                        <span className="text-xs text-slate-500 font-mono">
                          صفحه {timelinePage} از {timelinePagination.totalPages}
                        </span>

                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={timelinePage >= timelinePagination.totalPages || timelineLoading}
                          onClick={() => fetchTimelinePage(timelinePage + 1)}
                        >
                          صفحه بعد
                          <ChevronLeft className="w-4 h-4 mr-1" />
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 6: Educational Analytics (Phase 9.3) */}
                {activeTab === 'analytics' && (
                  <div className="space-y-6">
                    {analyticsLoading && !analyticsData ? (
                      <div className="py-16 flex flex-col items-center justify-center gap-2">
                        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs text-slate-400">در حال پردازش و محاسبه شاخص‌های تحلیلی...</span>
                      </div>
                    ) : analyticsData ? (
                      <>
                        {/* Hero Status Banner */}
                        <div className="p-5 bg-gradient-to-r from-[#14251E] via-[#1B3028] to-[#14251E] text-white rounded-2xl border border-[#263D32] shadow-md space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                              <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                                <TrendingUp className="w-6 h-6 text-brand-300" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold flex items-center gap-2">
                                  <span>موتور ارزیابی و تحلیل پیشرفت آموزشی</span>
                                  <span className="px-2 py-0.5 bg-brand-500/30 text-brand-200 border border-brand-400/30 rounded-full text-[10px] font-medium">پایش هوشمند</span>
                                </h4>
                                <p className="text-xs text-slate-300 mt-0.5">
                                  ارزیابی داده‌محور و قانون‌مند بر پایه آزمون‌ها، تکالیف، برنامه درسی و ساعات مطالعه واقعی
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap">
                              {/* Trend Pill */}
                              <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-2 text-xs font-bold">
                                <span className="text-[11px] text-slate-300">روند ۳۰ روز اخیر:</span>
                                {analyticsData.trend?.status === 'IMPROVING' && (
                                  <span className="text-emerald-400 flex items-center gap-1">
                                    <span>صعودی</span>
                                    <ArrowUpRight className="w-4 h-4" />
                                  </span>
                                )}
                                {analyticsData.trend?.status === 'STABLE' && (
                                  <span className="text-[#A4C9D9] flex items-center gap-1">
                                    <span>باثبات</span>
                                    <Minus className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                {analyticsData.trend?.status === 'DECLINING' && (
                                  <span className="text-rose-400 flex items-center gap-1">
                                    <span>کاهشی</span>
                                    <ArrowDownRight className="w-4 h-4" />
                                  </span>
                                )}
                                {analyticsData.trend?.status === 'NO_DATA' && (
                                  <span className="text-slate-400">داده ناکافی</span>
                                )}
                              </div>

                              {/* Attention Pill */}
                              <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                                analyticsData.attention?.status === 'NEEDS_ATTENTION'
                                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                                  : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                              }`}>
                                {analyticsData.attention?.status === 'NEEDS_ATTENTION' ? (
                                  <>
                                    <AlertTriangle className="w-4 h-4" />
                                    <span>نیازمند توجه مشاور</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>وضعیت تحصیلی نرمال</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Attention Reasons if flagged */}
                          {analyticsData.attention?.status === 'NEEDS_ATTENTION' && analyticsData.attention?.reasons?.length > 0 && (
                            <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-xs space-y-1">
                              <span className="font-bold text-rose-300 block">دلایل اعلام وضعیت نیازمند پیگیری:</span>
                              <ul className="list-disc list-inside text-rose-200 text-[11px] space-y-0.5">
                                {analyticsData.attention.reasons.map((r: string, i: number) => (
                                  <li key={i}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {/* Overall Metrics Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                            <span className="text-[11px] text-slate-500 block mb-1">معدل آزمون‌ها</span>
                            <span className="text-lg font-black text-brand-600 block">
                              {analyticsData.overall?.averageExamScore !== null ? `${analyticsData.overall?.averageExamScore}` : '—'}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">از ۲۰ نمره</span>
                          </div>

                          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                            <span className="text-[11px] text-slate-500 block mb-1">درصد قبولی آزمون</span>
                            <span className="text-lg font-black text-emerald-600 block">
                              {analyticsData.overall?.examPassRate !== null ? `${analyticsData.overall?.examPassRate}%` : '—'}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {analyticsData.overall?.passedExams || 0} از {analyticsData.overall?.completedExams || 0} قبولی
                            </span>
                          </div>

                          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                            <span className="text-[11px] text-slate-500 block mb-1">تحقق تکالیف درسی</span>
                            <span className="text-lg font-black text-brand-700 dark:text-brand-400 block">
                              {analyticsData.overall?.assignmentCompletionRate}%
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {analyticsData.overall?.submittedAssignments} از {analyticsData.overall?.totalAssignments} ارسال‌شده
                            </span>
                          </div>

                          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                            <span className="text-[11px] text-slate-500 block mb-1">زمان مطالعه ثبت‌شده</span>
                            <span className="text-lg font-black text-purple-600 block">
                              {analyticsData.overall?.totalStudyHours}h
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {analyticsData.overall?.totalStudyMinutes} دقیقه
                            </span>
                          </div>

                          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                            <span className="text-[11px] text-slate-500 block mb-1">تحقق برنامه درسی</span>
                            <span className="text-lg font-black text-teal-600 block">
                              {analyticsData.overall?.studyPlanCompletionRate}%
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">انطباق با برنامه مشاور</span>
                          </div>

                          <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                            <span className="text-[11px] text-slate-500 block mb-1">گزارش کارهای روزانه</span>
                            <span className="text-lg font-black text-amber-600 block">
                              {analyticsData.overall?.workReportCount}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">ثبت منظم مطالعه</span>
                          </div>
                        </div>

                        {/* Composite Performance Comparison Card */}
                        <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                          <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-brand-600" />
                            مقایسه تطبیقی شاخص‌های آموزشی و مطالعه (Performance Comparison & Summary)
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-700 space-y-2">
                              <span className="text-xs text-slate-500 font-bold block">تحقق برنامه مطالعاتی</span>
                              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                <div
                                  className="bg-teal-500 h-full rounded-full transition-all"
                                  style={{ width: `${Math.min(100, analyticsData.performanceSummary?.studyPlanCompletionRate || 0)}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-teal-600 font-mono block text-left">
                                {analyticsData.performanceSummary?.studyPlanCompletionRate || 0}%
                              </span>
                            </div>

                            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-700 space-y-2">
                              <span className="text-xs text-slate-500 font-bold block">مجموع ساعات مطالعه مفید</span>
                              <span className="text-base font-black text-purple-600 block">
                                {analyticsData.performanceSummary?.studyHours || 0} ساعت
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                ({analyticsData.performanceSummary?.studyMinutes || 0} دقیقه ثبت‌شده)
                              </span>
                            </div>

                            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-700 space-y-2">
                              <span className="text-xs text-slate-500 font-bold block">میانگین آزمون‌ها</span>
                              <span className="text-base font-black text-brand-600 block">
                                {analyticsData.performanceSummary?.examAverage !== null ? `${analyticsData.performanceSummary.examAverage} از ۲۰` : 'بدون آزمون'}
                              </span>
                              <span className="text-[10px] text-slate-400 block">ارزیابی کتبی و تستی</span>
                            </div>

                            <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/70 dark:border-slate-700 space-y-2">
                              <span className="text-xs text-slate-500 font-bold block">نرخ تحویل تکالیف</span>
                              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                <div
                                  className="bg-brand-600 h-full rounded-full transition-all"
                                  style={{ width: `${Math.min(100, analyticsData.performanceSummary?.assignmentCompletion || 0)}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-brand-700 dark:text-brand-400 font-mono block text-left">
                                {analyticsData.performanceSummary?.assignmentCompletion || 0}%
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Per-Course Breakdown Table */}
                        <div className="p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 space-y-4">
                          <h4 className="font-black text-sm text-slate-800 dark:text-white flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-brand-600" />
                            تفکیک عملکرد درسی به ازای دروس (Course Performance Breakdown)
                          </h4>

                          {coursesAnalytics && coursesAnalytics.length > 0 ? (
                            <div className="overflow-x-auto">
                              <table className="w-full text-right text-xs min-w-[640px]">
                                <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 border-b border-slate-100 dark:border-slate-700">
                                  <tr>
                                    <th className="p-3">نام درس</th>
                                    <th className="p-3">تعداد آزمون</th>
                                    <th className="p-3">میانگین آزمون</th>
                                    <th className="p-3">درصد قبولی</th>
                                    <th className="p-3">تکالیف</th>
                                    <th className="p-3">میانگین تکلیف</th>
                                    <th className="p-3">مدت مطالعه</th>
                                    <th className="p-3">شاخص ترکیبی</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                                  {coursesAnalytics.map((c: any) => (
                                    <tr key={c.courseId} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition">
                                      <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{c.courseTitle}</td>
                                      <td className="p-3 text-slate-500">{c.examCount} آزمون</td>
                                      <td className="p-3 font-bold text-brand-600">
                                        {c.averageExamScore !== null ? `${c.averageExamScore}` : '—'}
                                      </td>
                                      <td className="p-3">
                                        {c.examPassRate !== null ? (
                                          <span className="font-bold text-emerald-600">{c.examPassRate}%</span>
                                        ) : '—'}
                                      </td>
                                      <td className="p-3 text-slate-500">{c.assignmentCount} مورد</td>
                                      <td className="p-3 font-bold text-brand-700 dark:text-brand-400">
                                        {c.averageAssignmentScore !== null ? `${c.averageAssignmentScore}` : '—'}
                                      </td>
                                      <td className="p-3 font-mono text-purple-600 font-bold">{c.studyMinutes} د</td>
                                      <td className="p-3">
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                          c.compositePerformance === 'EXCELLENT'
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                            : c.compositePerformance === 'GOOD'
                                            ? 'bg-[#EAF2F5] text-[#244E60] dark:bg-[#1C2C34] dark:text-[#A4C9D9]'
                                            : c.compositePerformance === 'NEEDS_IMPROVEMENT'
                                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                            : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                        }`}>
                                          {c.compositePerformance === 'EXCELLENT' ? 'عالی' :
                                           c.compositePerformance === 'GOOD' ? 'مطلوب' :
                                           c.compositePerformance === 'NEEDS_IMPROVEMENT' ? 'نیازمند تقویت' : 'بدون ارزیابی'}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <EmptyState
                              title="اطلاعات درسی یافت نشد"
                              description="هنوز ارزیابی یا تکلیفی برای دروس ثبت نشده است."
                              compact
                            />
                          )}
                        </div>
                      </>
                    ) : (
                      <EmptyState
                        title="داده تحلیلی در دسترس نیست"
                        description="امکان دریافت شاخص‌های تحلیلی برای این پرونده وجود ندارد."
                      />
                    )}
                  </div>
                )}

                {/* Tab 7: Attendance (Phase 10) */}
                {activeTab === 'attendance' && (
                  <div className="space-y-6">
                    {/* Non-diagnostic Educational Review Alert Banner */}
                    {data.attendance?.summary?.reviewRecommended && (
                      <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-2xl flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block mb-1">نیازمند بررسی آموزشی (شاخص نظارتی):</span>
                          <p className="leading-relaxed">
                            بر اساس سوابق حضور، نرخ حضور یا تعداد غیبت‌های این دانش‌آموز به آستانه هشدار نظارتی رسیده است. این اعلان صرفاً یک شاخص آموزشی جهت پیگیری روند یادگیری بوده و جنبه تشخیصی ندارد.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Attendance KPI Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      <div className="p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-center shadow-xs">
                        <span className="text-[11px] text-slate-500 block mb-1">کل جلسات</span>
                        <span className="text-lg font-black text-slate-800 dark:text-slate-100 block">
                          {data.attendance?.summary?.totalSessions || 0}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">جلسه برگزارشده</span>
                      </div>

                      <div className="p-3.5 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900 text-center shadow-xs">
                        <span className="text-[11px] text-emerald-700 dark:text-emerald-300 block mb-1">حاضر</span>
                        <span className="text-lg font-black text-emerald-800 dark:text-emerald-200 block">
                          {data.attendance?.summary?.presentCount || 0}
                        </span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5">جلسه</span>
                      </div>

                      <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-900 text-center shadow-xs">
                        <span className="text-[11px] text-rose-700 dark:text-rose-300 block mb-1">غایب</span>
                        <span className="text-lg font-black text-rose-800 dark:text-rose-200 block">
                          {data.attendance?.summary?.absentCount || 0}
                        </span>
                        <span className="text-[10px] text-rose-600 dark:text-rose-400 block mt-0.5">جلسه غیبت</span>
                      </div>

                      <div className="p-3.5 bg-amber-50/60 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-900 text-center shadow-xs">
                        <span className="text-[11px] text-amber-700 dark:text-amber-300 block mb-1">تأخیر</span>
                        <span className="text-lg font-black text-amber-800 dark:text-amber-200 block">
                          {data.attendance?.summary?.lateCount || 0}
                        </span>
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 block mt-0.5">مورد ورود با تأخیر</span>
                      </div>

                      <div className="p-3.5 bg-[#EAF2F5]/70 dark:bg-[#1C2C34]/40 rounded-2xl border border-[#C4D9E2] dark:border-[#2C4452] text-center shadow-xs">
                        <span className="text-[11px] text-[#244E60] dark:text-[#A4C9D9] block mb-1">موجه</span>
                        <span className="text-lg font-black text-[#14323E] dark:text-[#E2EFF5] block">
                          {data.attendance?.summary?.excusedCount || 0}
                        </span>
                        <span className="text-[10px] text-[#3D697E] dark:text-[#A4C9D9] block mt-0.5">غیبت موجه</span>
                      </div>

                      <div className="p-3.5 bg-brand-50/70 dark:bg-brand-950/30 rounded-2xl border border-brand-200 dark:border-brand-900 text-center shadow-xs">
                        <span className="text-[11px] text-brand-800 dark:text-brand-300 block mb-1">نرخ انضباط حضور</span>
                        <span className="text-lg font-black text-brand-950 dark:text-brand-100 block">
                          {data.attendance?.summary?.totalSessions === 0 || data.attendance?.summary?.attendanceRate === null || data.attendance?.summary?.attendanceRate === undefined
                            ? 'N/A'
                            : `${data.attendance.summary.attendanceRate}%`}
                        </span>
                        <span className="text-[10px] text-brand-700 dark:text-brand-400 block mt-0.5">درصد حضور</span>
                      </div>
                    </div>

                    {/* Attendance Records Table */}
                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 p-4 space-y-3">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-brand-600" />
                        سوابق اخیر حضور و غیاب
                      </h4>

                      {!data.attendance?.recentRecords || data.attendance.recentRecords.length === 0 ? (
                        <EmptyState
                          title="هیچ داده حضور و غیابی ثبت نشده است"
                          description="هنوز جلسه‌ای برای این دانش‌آموز حضور و غیاب نشده است."
                          compact
                        />
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-right text-xs min-w-[550px]">
                            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 border-b border-slate-200 dark:border-slate-700">
                              <tr>
                                <th className="p-2.5">تاریخ جلسه</th>
                                <th className="p-2.5">زمان</th>
                                <th className="p-2.5">درس</th>
                                <th className="p-2.5">کلاس / دبیر</th>
                                <th className="p-2.5 text-center">وضعیت</th>
                                <th className="p-2.5">یادداشت</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                              {data.attendance.recentRecords.map((rec: any) => {
                                const status = translateAttendanceStatus(rec.status);
                                return (
                                  <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                                    <td className="p-2.5 font-bold text-slate-800 dark:text-slate-200">
                                      {formatDate(rec.session?.sessionDate)}
                                    </td>
                                    <td className="p-2.5 text-slate-500 font-mono">
                                      {rec.session?.startTime} - {rec.session?.endTime}
                                    </td>
                                    <td className="p-2.5 font-semibold text-brand-600 dark:text-brand-400">
                                      {rec.session?.course?.name || 'جلسه عمومی'}
                                    </td>
                                    <td className="p-2.5 text-slate-600 dark:text-slate-300">
                                      <div>{rec.session?.class?.name || '—'}</div>
                                      {rec.session?.teacher?.user && (
                                        <div className="text-[10px] text-slate-400">
                                          {rec.session.teacher.user.firstName} {rec.session.teacher.user.lastName}
                                        </div>
                                      )}
                                    </td>
                                    <td className="p-2.5 text-center">
                                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${status.bg} ${status.textCol} ${status.border}`}>
                                        {status.text}
                                      </span>
                                    </td>
                                    <td className="p-2.5 text-slate-500 dark:text-slate-400">
                                      {rec.notes || '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              بستن پرونده
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
