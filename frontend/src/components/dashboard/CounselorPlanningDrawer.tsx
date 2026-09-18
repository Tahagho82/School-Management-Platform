'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import {
  X,
  CalendarCheck,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Edit2,
  Trash2,
  Calendar,
  Layers,
  Sparkles,
  BarChart3,
  CheckSquare,
  FileSpreadsheet,
} from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { EmptyState } from '../ui/EmptyState';
import { formatDate } from '../../lib/utils';

export interface CounselorPlanningDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string | null;
  onPlanUpdated?: () => void;
}

export function CounselorPlanningDrawer({
  isOpen,
  onClose,
  studentId,
  onPlanUpdated,
}: CounselorPlanningDrawerProps) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'daily' | 'weekly' | 'add_activity'>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [progressData, setProgressData] = useState<any>(null);
  const [dailyData, setDailyData] = useState<any>(null);
  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);

  // Add Item form state
  const [newItem, setNewItem] = useState({
    title: '',
    subject: '',
    courseId: '',
    activityType: 'مطالعه',
    dayOfWeek: 0,
    scheduledTime: '16:00',
    scheduledDate: '',
    durationMinutes: 60,
    priority: 'MEDIUM',
    notes: '',
  });
  const [submittingItem, setSubmittingItem] = useState(false);

  // Status updating state
  const [updatingStatus, setUpdatingStatus] = useState(false);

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

  const fetchAllData = async () => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    try {
      const [prog, daily, weekly, coursesRes] = await Promise.all([
        api.get<any>(`/study-plans/students/${studentId}/progress`),
        api.get<any>(`/study-plans/students/${studentId}/daily`),
        api.get<any>(`/study-plans/students/${studentId}/weekly`),
        api.get<any>('/courses').catch(() => []),
      ]);
      setProgressData(prog);
      setDailyData(daily);
      setWeeklyData(weekly);
      setCourses(coursesRes || []);
    } catch (err: any) {
      setError(err.message || 'خطا در بارگذاری اطلاعات برنامه‌ریزی درسی');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && studentId) {
      fetchAllData();
    }
  }, [isOpen, studentId]);

  const handleUpdatePlanStatus = async (newStatus: string) => {
    const planId = progressData?.activePlan?.id;
    if (!planId) return;
    setUpdatingStatus(true);
    try {
      await api.patch(`/study-plans/${planId}/status`, { status: newStatus });
      toast.success(`وضعیت برنامه مطالعاتی به ${newStatus} تغییر یافت`);
      await fetchAllData();
      if (onPlanUpdated) onPlanUpdated();
    } catch (err: any) {
      toast.error(err.message || 'خطا در تغییر وضعیت برنامه');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const planId = progressData?.activePlan?.id;
    if (!planId) {
      toast.error('هیچ برنامه مطالعاتی فعالی برای این دانش‌آموز وجود ندارد');
      return;
    }
    setSubmittingItem(true);
    try {
      await api.post(`/study-plans/${planId}/items`, {
        ...newItem,
        dayOfWeek: Number(newItem.dayOfWeek),
        durationMinutes: Number(newItem.durationMinutes),
        courseId: newItem.courseId || undefined,
        scheduledDate: newItem.scheduledDate || undefined,
      });
      toast.success('فعالیت جدید با موفقیت به برنامه افزوده شد');
      setNewItem({
        title: '',
        subject: '',
        courseId: '',
        activityType: 'مطالعه',
        dayOfWeek: 0,
        scheduledTime: '16:00',
        scheduledDate: '',
        durationMinutes: 60,
        priority: 'MEDIUM',
        notes: '',
      });
      setActiveTab('daily');
      await fetchAllData();
      if (onPlanUpdated) onPlanUpdated();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ثبت فعالیت جدید');
    } finally {
      setSubmittingItem(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('آیا از حذف این فعالیت اطمینان دارید؟')) return;
    try {
      await api.delete(`/study-plans/items/${itemId}`);
      toast.success('فعالیت با موفقیت حذف گردید');
      await fetchAllData();
      if (onPlanUpdated) onPlanUpdated();
    } catch (err: any) {
      toast.error(err.message || 'خطا در حذف فعالیت');
    }
  };

  if (!isOpen) return null;

  const activePlan = progressData?.activePlan;
  const isPlanLocked = activePlan?.status === 'COMPLETED' || activePlan?.status === 'ARCHIVED';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs transition-opacity animate-fade-in">
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 md:pl-10">
        <div className="w-screen max-w-3xl bg-white shadow-2xl flex flex-col h-full border-r border-slate-200 animate-slide-left">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-sm">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-800">
                    هدایت تحصیلی و برنامه‌ریزی: {progressData?.student?.firstName} {progressData?.student?.lastName}
                  </h2>
                  {activePlan?.status && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        activePlan.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : activePlan.status === 'DRAFT'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : activePlan.status === 'COMPLETED'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {activePlan.status}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  پایه: {progressData?.student?.gradeLevel || 'نامشخص'} • برنامه: {activePlan?.title || 'بدون برنامه فعال'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={fetchAllData}
                disabled={loading}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg transition"
                title="تازه‌سازی اطلاعات"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg transition"
                title="بستن پنجره"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Plan Lifecycle Status Bar */}
          {activePlan && (
            <div className="px-5 py-2.5 bg-indigo-50/60 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-indigo-900 font-medium">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>وضعیت چرخه برنامه مطالعاتی:</span>
                <span className="font-bold text-indigo-700">{activePlan.title}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {(['DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED'] as const).map((st) => (
                  <button
                    key={st}
                    disabled={updatingStatus || activePlan.status === st}
                    onClick={() => handleUpdatePlanStatus(st)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      activePlan.status === st
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    {st === 'DRAFT'
                      ? 'پیش‌نویس'
                      : st === 'ACTIVE'
                      ? 'فعال'
                      : st === 'COMPLETED'
                      ? 'تکمیل‌شده'
                      : 'بایگانی'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tabs Header */}
          <div className="px-5 border-b border-slate-100 flex items-center gap-2 bg-white">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
                activeTab === 'overview'
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>خلاصه و پیشرفت تحصیلی</span>
            </button>
            <button
              onClick={() => setActiveTab('daily')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
                activeTab === 'daily'
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>برنامه امروز من ({dailyData?.items?.length || 0})</span>
            </button>
            <button
              onClick={() => setActiveTab('weekly')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
                activeTab === 'weekly'
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>برنامه هفتگی ۷ روزه</span>
            </button>
            <button
              onClick={() => setActiveTab('add_activity')}
              disabled={isPlanLocked}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
                activeTab === 'add_activity'
                  ? 'border-brand-600 text-brand-700'
                  : isPlanLocked
                  ? 'border-transparent text-slate-300 cursor-not-allowed'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>افزودن فعالیت به برنامه</span>
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {isPlanLocked && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>این برنامه در وضعیت {activePlan.status} قرار دارد و تغییر فعالیت‌ها در آن قفل شده است.</span>
              </div>
            )}

            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && progressData && (
              <div className="space-y-5">
                {/* 4 KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                    <span className="text-[11px] text-slate-400 font-medium block">کل فعالیت‌ها</span>
                    <span className="text-xl font-bold text-slate-800 font-mono">
                      {progressData.summary?.totalActivities || 0}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-center">
                    <span className="text-[11px] text-emerald-700 font-medium block">تکمیل‌شده</span>
                    <span className="text-xl font-bold text-emerald-700 font-mono">
                      {progressData.summary?.completedActivities || 0}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 text-center">
                    <span className="text-[11px] text-blue-700 font-medium block">درصد تحقق برنامه</span>
                    <span className="text-xl font-bold text-blue-700 font-mono">
                      %{progressData.summary?.completionRate || 0}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200 text-center">
                    <span className="text-[11px] text-purple-700 font-medium block">مطالعه موثر (ساعت)</span>
                    <span className="text-xl font-bold text-purple-700 font-mono">
                      {Math.round((progressData.summary?.totalStudyMinutes || 0) / 60)} /{' '}
                      {Math.round((progressData.summary?.totalPlannedMinutes || 0) / 60)}
                    </span>
                  </div>
                </div>

                {/* Status Distribution */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h4 className="text-xs font-bold text-slate-700">توزیع وضعیت فعالیت‌های برنامه مطالعاتی</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <span className="text-xs text-emerald-800">تکمیل‌شده (COMPLETED)</span>
                      <span className="text-sm font-bold text-emerald-900 font-mono">
                        {progressData.summary?.statusDistribution?.COMPLETED || 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-between">
                      <span className="text-xs text-blue-800">در حال اجرا (IN_PROGRESS)</span>
                      <span className="text-sm font-bold text-blue-900 font-mono">
                        {progressData.summary?.statusDistribution?.IN_PROGRESS || 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-between">
                      <span className="text-xs text-slate-700">در انتظار (TODO)</span>
                      <span className="text-sm font-bold text-slate-800 font-mono">
                        {progressData.summary?.statusDistribution?.TODO || 0}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-between">
                      <span className="text-xs text-rose-800">از دست رفته (MISSED)</span>
                      <span className="text-sm font-bold text-rose-900 font-mono">
                        {progressData.summary?.statusDistribution?.MISSED || 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Day-by-Day Performance Strip */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h4 className="text-xs font-bold text-slate-700">عملکرد ۷ روزه هفته (شنبه تا جمعه)</h4>
                  <div className="space-y-2">
                    {progressData.weeklySchedule?.map((day: any) => (
                      <div key={day.dayIndex} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 w-16">{day.dayName}</span>
                          <span className="text-slate-400">
                            {day.completed} از {day.total} آیتم انجام شده
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-28 bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-brand-600 h-full rounded-full transition-all"
                              style={{ width: `${day.percentage}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold text-slate-700 w-10 text-left">
                            %{day.percentage}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: DAILY */}
            {activeTab === 'daily' && dailyData && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs text-slate-500">
                    روز: <span className="font-bold text-slate-800">{dailyData.dayName}</span> • تاریخ:{' '}
                    <span className="font-mono font-bold text-slate-800">{dailyData.date}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    درصد تحقق روزانه: <span className="font-bold text-brand-600 font-mono">%{dailyData.completionRate}</span>
                  </div>
                </div>

                {dailyData.items?.length === 0 ? (
                  <EmptyState
                    title="هیچ برنامه‌ای برای امروز تعریف نشده است"
                    description="می‌توانید از تب افزودن فعالیت، برنامه مطالعاتی این روز را تکمیل نمایید."
                    icon={<CalendarCheck className="w-10 h-10 text-slate-400" />}
                  />
                ) : (
                  <div className="space-y-2.5">
                    {dailyData.items.map((item: any) => (
                      <div
                        key={item.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                          item.status === 'COMPLETED'
                            ? 'bg-emerald-50/40 border-emerald-200'
                            : item.status === 'IN_PROGRESS'
                            ? 'bg-blue-50/40 border-blue-200'
                            : item.status === 'MISSED'
                            ? 'bg-rose-50/40 border-rose-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">{item.subject}:</span>
                            <span className="text-xs font-medium text-slate-700">{item.title}</span>
                            {item.course && (
                              <span className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                                {item.course.name}
                              </span>
                            )}
                            <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                              {item.activityType}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1 font-mono">
                              <Clock className="w-3 h-3" />
                              {item.scheduledTime || 'زمان آزاد'} ({item.durationMinutes} دقیقه)
                            </span>
                            {item.workReports?.length > 0 && (
                              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                                <FileSpreadsheet className="w-3 h-3" />
                                دارای گزارش کار ثبت‌شده
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                              item.status === 'COMPLETED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.status === 'IN_PROGRESS'
                                ? 'bg-blue-100 text-blue-800'
                                : item.status === 'MISSED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {item.status}
                          </span>
                          {!isPlanLocked && (
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 transition"
                              title="حذف فعالیت"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: WEEKLY */}
            {activeTab === 'weekly' && weeklyData && (
              <div className="space-y-4">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-slate-600">
                    مجموع فعالیت‌های هفتگی: <strong className="text-slate-800">{weeklyData.summary?.totalActivities}</strong>
                  </span>
                  <span className="text-slate-600">
                    تکمیل شده: <strong className="text-emerald-700">{weeklyData.summary?.totalCompleted}</strong>
                  </span>
                  <span className="text-slate-600">
                    درصد تحقق هفتگی: <strong className="text-blue-700 font-mono">%{weeklyData.summary?.completionRate}</strong>
                  </span>
                </div>

                <div className="space-y-3">
                  {weeklyData.days?.map((day: any) => (
                    <div key={day.dayIndex} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 text-xs">{day.dayName}</span>
                          <span className="text-[11px] text-slate-400 font-mono">({day.items.length} فعالیت)</span>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-slate-600">%{day.percentage}</span>
                      </div>

                      {day.items.length === 0 ? (
                        <p className="text-[11px] text-slate-400 py-1">فعالیتی برای این روز تعریف نشده است.</p>
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-2">
                          {day.items.map((item: any) => (
                            <div
                              key={item.id}
                              className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-bold text-slate-800">{item.subject}: </span>
                                <span className="text-slate-600">{item.title}</span>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  {item.scheduledTime || 'زمان آزاد'} ({item.durationMinutes} د)
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  item.status === 'COMPLETED'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : item.status === 'IN_PROGRESS'
                                    ? 'bg-blue-100 text-blue-800'
                                    : item.status === 'MISSED'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {item.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: ADD ACTIVITY */}
            {activeTab === 'add_activity' && (
              <form onSubmit={handleCreateActivity} className="space-y-4">
                <div className="p-3.5 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-900">
                  فعالیت جدید مستقیماً به برنامه فعال <strong>{activePlan?.title}</strong> متصل شده و در تقویم و تایم‌لاین دانش‌آموز منعکس خواهد شد.
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">عنوان مبحث / موضوع</label>
                    <input
                      type="text"
                      required
                      value={newItem.title}
                      onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
                      placeholder="مثلاً: حل تست‌های مبحث الکتریسیته ساکن"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نام درس</label>
                    <input
                      type="text"
                      required
                      value={newItem.subject}
                      onChange={(e) => setNewItem({ ...newItem, subject: e.target.value })}
                      placeholder="مثلاً: فیزیک ۳"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">درس رسمی (اختیاری)</label>
                    <select
                      value={newItem.courseId}
                      onChange={(e) => setNewItem({ ...newItem, courseId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="">-- بدون انتساب مستقیم به درس --</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نوع فعالیت</label>
                    <select
                      value={newItem.activityType}
                      onChange={(e) => setNewItem({ ...newItem, activityType: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="مطالعه">مطالعه</option>
                      <option value="تست‌زنی">تست‌زنی</option>
                      <option value="خلاصه‌نویسی">خلاصه‌نویسی</option>
                      <option value="حل تمرین">حل تمرین</option>
                      <option value="مرور">مرور</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">روز هفته</label>
                    <select
                      value={newItem.dayOfWeek}
                      onChange={(e) => setNewItem({ ...newItem, dayOfWeek: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-brand-500"
                    >
                      <option value={0}>شنبه</option>
                      <option value={1}>یکشنبه</option>
                      <option value={2}>دوشنبه</option>
                      <option value={3}>سه‌شنبه</option>
                      <option value={4}>چهارشنبه</option>
                      <option value={5}>پنج‌شنبه</option>
                      <option value={6}>جمعه</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ساعت اجرا</label>
                    <input
                      type="text"
                      value={newItem.scheduledTime}
                      onChange={(e) => setNewItem({ ...newItem, scheduledTime: e.target.value })}
                      placeholder="16:00"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">مدت زمان (دقیقه)</label>
                    <input
                      type="number"
                      min={10}
                      value={newItem.durationMinutes}
                      onChange={(e) => setNewItem({ ...newItem, durationMinutes: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">یادداشت مشاور برای دانش‌آموز</label>
                  <textarea
                    rows={2}
                    value={newItem.notes}
                    onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
                    placeholder="توصیه‌های ویژه برای نحوه مطالعه این مبحث..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <Button
                    type="submit"
                    disabled={submittingItem || isPlanLocked}
                    className="bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl"
                  >
                    {submittingItem ? 'در حال افزودن...' : 'ثبت و افزودن به برنامه'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
