'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { StudyPlanItem, WorkReport, Assignment, Task } from '../../types';
import { StatsCard } from '../ui/StatsCard';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';
import { DashboardSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import {
  CalendarCheck,
  Clock,
  BookOpen,
  CheckSquare,
  CheckCircle2,
  Circle,
  Plus,
  Zap,
  Send,
  Sparkles,
  Calendar,
  Eye,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BarChart3,
  MessageSquare,
} from 'lucide-react';
import { formatDate, getPersianDayName, translatePriority, translateAssignmentStatus } from '../../lib/utils';
import { StudentExamView } from './StudentExamView';
import { Student360Drawer } from './Student360Drawer';
import { TimetableManagementView } from './TimetableManagementView';
import { CalendarView } from './CalendarView';
import { StudentAttendanceView } from './StudentAttendanceView';
import { LmsWorkspaceView } from './LmsWorkspaceView';
import { ChatConsultationModal } from '../chat/ChatConsultationModal';

export function StudentView({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange?: (tab: string) => void;
}) {
  const [stats, setStats] = useState<any>(null);
  const [todayItems, setTodayItems] = useState<StudyPlanItem[]>([]);
  const [allPlans, setAllPlans] = useState<any[]>([]);
  const [scheduleFilter, setScheduleFilter] = useState<'today' | 'tomorrow' | 'week'>('today');
  const [workReports, setWorkReports] = useState<WorkReport[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [coursesAnalytics, setCoursesAnalytics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // Quick work report modal
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isStudent360Open, setIsStudent360Open] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [quickReport, setQuickReport] = useState<{
    date?: string;
    activity: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    status: string;
    notes: string;
    description: string;
    studyPlanItemId?: string;
  }>({
    date: new Date().toISOString().split('T')[0],
    activity: '',
    startTime: '16:00',
    endTime: '17:30',
    durationMinutes: 90,
    status: 'DONE',
    notes: '',
    description: '',
    studyPlanItemId: undefined,
  });

  // Homework submit modal
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [submissionContent, setSubmissionContent] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  const calculateAutoDuration = (start: string, end: string) => {
    try {
      const [startH, startM] = start.split(':').map(Number);
      const [endH, endM] = end.split(':').map(Number);
      const diffMinutes = endH * 60 + endM - (startH * 60 + startM);
      return diffMinutes > 0 ? diffMinutes : 60;
    } catch {
      return 60;
    }
  };

  const handleTimeChange = (type: 'start' | 'end', val: string) => {
    const next = { ...quickReport, [type === 'start' ? 'startTime' : 'endTime']: val };
    const dur = calculateAutoDuration(next.startTime, next.endTime);
    setQuickReport({ ...next, durationMinutes: dur });
  };

  const setPresetActivity = (title: string, duration: number) => {
    setQuickReport((prev) => ({
      ...prev,
      activity: title,
      durationMinutes: duration,
    }));
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, reportsData, assignmentsData, tasksData, plansData, analyticsRes, coursesRes] = await Promise.all([
        api.get<any>('/dashboard/stats'),
        api.get<WorkReport[]>('/work-reports'),
        api.get<Assignment[]>('/assignments'),
        api.get<Task[]>('/tasks?view=assigned'),
        api.get<any[]>('/study-plans'),
        api.get<any>('/analytics/students/me').catch(() => null),
        api.get<any[]>('/analytics/students/me/courses').catch(() => []),
      ]);
      setStats(statsData);
      setTodayItems(statsData?.todayPlanItems || []);
      setWorkReports(reportsData);
      setAssignments(assignmentsData);
      setTasks(tasksData);
      setAllPlans(plansData);
      setAnalyticsData(analyticsRes);
      setCoursesAnalytics(coursesRes);
    } catch (err) {
      console.error('Error fetching student data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateItemStatus = async (itemId: string, newStatus: string) => {
    try {
      await api.patch(`/study-plans/items/${itemId}/status`, {
        status: newStatus,
        isCompleted: newStatus === 'COMPLETED',
      });
      fetchData();
    } catch (err) {
      console.error('Error updating item status', err);
    }
  };

  const handleToggleItem = async (itemId: string, currentStatus: boolean) => {
    try {
      await api.patch(`/study-plans/items/${itemId}/toggle`, { isCompleted: !currentStatus });
      fetchData();
    } catch (err) {
      console.error('Error toggling item status', err);
    }
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/work-reports', quickReport);
      setIsReportModalOpen(false);
      setQuickReport({
        date: new Date().toISOString().split('T')[0],
        activity: '',
        startTime: '16:00',
        endTime: '17:30',
        durationMinutes: 90,
        status: 'DONE',
        notes: '',
        description: '',
      });
      toast.success('گزارش کار با موفقیت ثبت شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت گزارش کار');
    }
  };

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    try {
      await api.post(`/assignments/${selectedAssignment.id}/submissions`, {
        content: submissionContent,
      });
      setSelectedAssignment(null);
      setSubmissionContent('');
      toast.success('پاسخ تکلیف با موفقیت ارسال شد');
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ارسال پاسخ تکلیف');
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      fetchData();
    } catch (err) {
      console.error('Error updating task status', err);
    }
  };

  if (loading && !stats) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Student 360 Profile Banner */}
      <div className="bg-gradient-to-l from-indigo-600 via-indigo-700 to-brand-700 rounded-2xl p-4 md:p-5 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-xs flex items-center justify-center border border-white/20">
            <Sparkles className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span>پرونده جامع ۳۶۰ درجه تحصیلی من</span>
              <span className="px-2 py-0.5 bg-white/20 rounded-full text-[10px] font-semibold">Student 360</span>
            </h2>
            <p className="text-xs text-indigo-100 mt-0.5">
              مشاهده کارنامه جامع، میانگین آزمون‌ها، تکالیف درسی، برنامه‌ریزی و تایم‌لاین کامل پیشرفت تحصیلی
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsChatModalOpen(true)}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>گفتگو و مشاوره آنلاین</span>
          </button>
          <button
            type="button"
            onClick={() => setIsStudent360Open(true)}
            className="px-4 py-2.5 bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>مشاهده پرونده جامع من</span>
          </button>
        </div>
      </div>

      {/* Educational Analytics Quick Status (Phase 9.3) */}
      {analyticsData && (activeTab === 'overview' || activeTab === 'analytics') && (
        <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
          analyticsData.attention?.status === 'NEEDS_ATTENTION'
            ? 'bg-rose-50/70 border-rose-200'
            : 'bg-emerald-50/70 border-emerald-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              analyticsData.attention?.status === 'NEEDS_ATTENTION'
                ? 'bg-rose-100 text-rose-600'
                : 'bg-emerald-100 text-emerald-600'
            }`}>
              {analyticsData.attention?.status === 'NEEDS_ATTENTION' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs text-slate-800">وضعیت پایش آموزشی من (قاعده‌محور):</span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                  analyticsData.attention?.status === 'NEEDS_ATTENTION'
                    ? 'bg-rose-200 text-rose-800'
                    : 'bg-emerald-200 text-emerald-800'
                }`}>
                  {analyticsData.attention?.status === 'NEEDS_ATTENTION' ? 'نیازمند بررسی و پیگیری مشاور (قاعده‌محور)' : 'وضعیت عادی و مطلوب'}
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white text-slate-700 flex items-center gap-1 border border-slate-200">
                  {analyticsData.trend?.status === 'IMPROVING' && <><span>روند صعودی</span><ArrowUpRight className="w-3 h-3 text-emerald-600" /></>}
                  {analyticsData.trend?.status === 'STABLE' && <><span>روند باثبات</span><Minus className="w-3 h-3 text-blue-600" /></>}
                  {analyticsData.trend?.status === 'DECLINING' && <><span>روند کاهشی</span><ArrowDownRight className="w-3 h-3 text-rose-600" /></>}
                  {analyticsData.trend?.status === 'NO_DATA' && <span>داده ناکافی</span>}
                </span>
                <span className="text-slate-400 text-xs">|</span>
                <span className="text-xs text-slate-600">
                  معدل آزمون‌ها: <strong className="text-brand-700 font-mono">{analyticsData.overall?.averageExamScore !== null ? analyticsData.overall?.averageExamScore : '—'}</strong>
                </span>
                <span className="text-slate-400 text-xs">•</span>
                <span className="text-xs text-slate-600">
                  تحقق تکالیف: <strong className="text-indigo-700 font-mono">{analyticsData.overall?.assignmentCompletionRate}%</strong>
                </span>
              </div>
              {analyticsData.attention?.status === 'NEEDS_ATTENTION' && analyticsData.attention?.reasons?.length > 0 && (
                <div className="text-[11px] text-rose-700 mt-1.5 space-y-1">
                  <span className="text-[10px] text-slate-500 block font-normal">
                    قواعد فعال‌شده جهت بررسی بیشتر توسط مشاور:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {analyticsData.attention.reasons.map((r: string, idx: number) => (
                      <span key={idx} className="bg-rose-100 px-2 py-0.5 rounded text-[10px] font-medium">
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
            onClick={() => setIsStudent360Open(true)}
            className="text-xs font-bold px-3 py-1.5 bg-white text-brand-700 rounded-xl border border-slate-200 shadow-2xs hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>تحلیل ۳۶۰ درجه و نمودارها</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          </button>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          title="برنامه‌های امروز من"
          value={stats?.todayTotalItemsCount || 0}
          subtitle={`${stats?.todayCompletedItemsCount || 0} آیتم تکمیل شده`}
          icon={<CalendarCheck className="w-5 h-5" />}
          color="emerald"
        />
        <StatsCard
          title="مجموع مطالعه این هفته"
          value={`${stats?.totalStudyMinutesThisWeek || 0} دقیقه`}
          subtitle={`${Math.round((stats?.totalStudyMinutesThisWeek || 0) / 60)} ساعت مفید`}
          icon={<Clock className="w-5 h-5" />}
          color="blue"
        />
        <StatsCard
          title="تکالیف درسی در انتظار"
          value={stats?.pendingAssignmentsCount || 0}
          icon={<BookOpen className="w-5 h-5" />}
          color="purple"
        />
        <StatsCard
          title="تسک‌های آموزشی شخصی"
          value={stats?.myTasksCount || 0}
          icon={<CheckSquare className="w-5 h-5" />}
          color="amber"
        />
      </div>

      {/* Study Plan Section (Interactive Today/Tomorrow/Week) */}
      {(activeTab === 'schedule' || activeTab === 'overview') && (() => {
        const jsDay = new Date().getDay();
        const todayDayOfWeek = (jsDay + 1) % 7;
        const tomorrowDayOfWeek = (todayDayOfWeek + 1) % 7;

        const allItemsList = allPlans.flatMap((p) => p.items || []);
        const displayedItems =
          scheduleFilter === 'today'
            ? allItemsList.filter((i: any) => i.dayOfWeek === todayDayOfWeek)
            : scheduleFilter === 'tomorrow'
            ? allItemsList.filter((i: any) => i.dayOfWeek === tomorrowDayOfWeek)
            : allItemsList;

        return (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <h3 className="font-bold text-slate-800 text-base">برنامه مطالعاتی هدایت تحصیلی (v1.0.1)</h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  نمای سه‌گانه زمانی و امکان تغییر وضعیت به ۴ حالت مختلف
                </p>
              </div>
              <div className="flex items-center gap-2">
                {/* Timeline Tabs */}
                <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 text-xs font-bold">
                  <button
                    onClick={() => setScheduleFilter('today')}
                    className={`px-3 py-1 rounded-lg transition ${
                      scheduleFilter === 'today' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    امروز
                  </button>
                  <button
                    onClick={() => setScheduleFilter('tomorrow')}
                    className={`px-3 py-1 rounded-lg transition ${
                      scheduleFilter === 'tomorrow' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    فردا
                  </button>
                  <button
                    onClick={() => setScheduleFilter('week')}
                    className={`px-3 py-1 rounded-lg transition ${
                      scheduleFilter === 'week' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    کل هفته
                  </button>
                </div>

                <button
                  onClick={() => {
                    setFormError(null);
                    setIsReportModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>ثبت سریع گزارش مطالعه</span>
                </button>
              </div>
            </div>

            <div className="p-5 space-y-3">
              {displayedItems.length > 0 ? (
                displayedItems.map((item: any) => {
                  const prio = translatePriority(item.priority);
                  const isDone = item.status === 'COMPLETED' || item.isCompleted;
                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-4 ${
                        isDone
                          ? 'bg-emerald-50/40 border-emerald-200 text-slate-500'
                          : item.status === 'MISSED'
                          ? 'bg-rose-50/40 border-rose-200'
                          : item.status === 'IN_PROGRESS'
                          ? 'bg-blue-50/40 border-blue-200'
                          : 'bg-white border-slate-200/90'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <button
                          type="button"
                          disabled={isDone}
                          onClick={() => !isDone && handleToggleItem(item.id, isDone)}
                          className={`focus:outline-none ${isDone ? 'cursor-default' : 'cursor-pointer'}`}
                          title={isDone ? 'فعالیت تکمیل شده است' : 'تغییر وضعیت'}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300 hover:text-brand-500 shrink-0 transition" />
                          )}
                        </button>
                        <div>
                          <div className="text-xs font-bold text-slate-800 flex items-center gap-2">
                            <span>{item.subject}:</span>
                            <span className={isDone ? 'line-through text-slate-500' : ''}>{item.title}</span>
                            <span className="text-[11px] font-normal text-slate-400">({item.activityType || 'مطالعه'})</span>
                            {item.course && (
                              <span className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                                {item.course.name}
                              </span>
                            )}
                            {scheduleFilter === 'week' && (
                              <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                                {getPersianDayName(item.dayOfWeek)}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span className="font-mono">{item.scheduledTime || 'زمان آزاد'}</span>
                            <span>•</span>
                            <span>{item.durationMinutes} دقیقه</span>
                            {item.workReports?.length > 0 && (
                              <span className="text-emerald-600 font-semibold flex items-center gap-1 mr-2 text-[10px]">
                                <CheckCircle2 className="w-3 h-3" />
                                دارای گزارش کار ثبت‌شده
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isDone ? (
                          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-lg flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>تکمیل شد</span>
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {item.status === 'TODO' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateItemStatus(item.id, 'IN_PROGRESS')}
                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 transition cursor-pointer"
                              >
                                شروع مطالعه
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                const timeStr = item.scheduledTime || '16:00';
                                const [startH, startM] = timeStr.includes(':') ? timeStr.split(':').map(Number) : [16, 0];
                                const dur = item.durationMinutes || 60;
                                const totalEndM = (startH * 60 + (startM || 0) + dur);
                                const endH = Math.floor(totalEndM / 60) % 24;
                                const endM = totalEndM % 60;
                                const endFormatted = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

                                setQuickReport({
                                  activity: `${item.subject}: ${item.title}`,
                                  startTime: timeStr,
                                  endTime: endFormatted,
                                  durationMinutes: dur,
                                  status: 'DONE',
                                  notes: item.notes || '',
                                  description: `گزارش تکمیل فعالیت مطالعاتی: ${item.title}`,
                                  studyPlanItemId: item.id,
                                });
                                setIsReportModalOpen(true);
                              }}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition shadow-2xs flex items-center gap-1 cursor-pointer"
                            >
                              <Zap className="w-3.5 h-3.5 text-amber-300" />
                              <span>پایان و ثبت گزارش کار</span>
                            </button>
                            {item.status !== 'MISSED' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateItemStatus(item.id, 'MISSED')}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg border border-rose-200 transition cursor-pointer"
                                title="ثبت به عنوان معوق"
                              >
                                انجام نشد
                              </button>
                            )}
                            {item.status === 'MISSED' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateItemStatus(item.id, 'TODO')}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
                              >
                                تلاش مجدد
                              </button>
                            )}
                          </div>
                        )}
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${prio.bg} ${prio.textCol}`}>
                          {prio.text}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-slate-400 text-xs">
                  برای این بازه زمانی برنامه‌ای تنظیم نشده است.
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Work Reports Section */}
      {(activeTab === 'work-reports' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-base">دفترچه گزارش کارهای روزانه دانش‌آموز</h3>
              <p className="text-xs text-slate-400 mt-0.5">ثبت دقیق ساعات مطالعه و تمرکز جهت بررسی مشاور</p>
            </div>
            <button
              onClick={() => {
                setFormError(null);
                setIsReportModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت رکورد جدید</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">فعالیت و مبحث</th>
                  <th className="p-3.5">ساعت شروع و پایان</th>
                  <th className="p-3.5">مدت مطالعه</th>
                  <th className="p-3.5">کیفیت / وضعیت</th>
                  <th className="p-3.5">یادداشت من</th>
                  <th className="p-3.5">تاریخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workReports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-3.5 font-bold text-slate-800">{r.activity}</td>
                    <td className="p-3.5 font-mono text-slate-500" dir="ltr">{r.startTime} - {r.endTime}</td>
                    <td className="p-3.5 font-bold text-brand-600">{r.durationMinutes} دقیقه</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full font-bold text-[10px]">
                        انجام شد
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-500 max-w-xs truncate">{r.notes || r.description || '—'}</td>
                    <td className="p-3.5 text-slate-400">{formatDate(r.reportDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Homework / Assignments */}
      {(activeTab === 'assignments' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">تکالیف درسی و ارسال پاسخ</h3>
            <p className="text-xs text-slate-400 mt-0.5">تکالیف محول شده از سوی دبیران</p>
          </div>

          <div className="p-5 space-y-3">
            {assignments.map((a) => {
              const mySub = a.submissions && a.submissions.length > 0 ? a.submissions[0] : null;
              const statusInfo = mySub ? translateAssignmentStatus(mySub.status) : null;
              return (
                <div key={a.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-800 text-sm">{a.title}</h4>
                        {a.course && (
                          <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md text-[10px] font-bold border border-indigo-200/60">
                            درس: {a.course.name}
                          </span>
                        )}
                        {onTabChange && (
                          <button
                            type="button"
                            onClick={() => onTabChange('lms')}
                            className="px-2 py-0.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-md text-[10px] font-bold border border-purple-200/60 transition flex items-center gap-1 cursor-pointer"
                            title="مشاهده دوره در سامانه یادگیری LMS"
                          >
                            <BookOpen className="w-3 h-3 text-purple-600" />
                            <span>مشاهده در LMS</span>
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                    </div>
                    <div className="text-left text-xs text-slate-500">
                      <div>مهلت: {formatDate(a.dueDate)}</div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                    {mySub ? (
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusInfo?.bg} ${statusInfo?.textCol}`}>
                          {statusInfo?.text}
                        </span>
                        {mySub.score !== null && (
                          <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                            نمره: {mySub.score} از ۲۰
                          </span>
                        )}
                        {mySub.feedback && (
                          <span className="text-slate-500 text-[11px]">بازخورد دبیر: {mySub.feedback}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-bold text-[10px]">
                        هنوز پاسخ ارسال نشده
                      </span>
                    )}

                    <button
                      onClick={() => {
                        setSelectedAssignment(a);
                        setSubmissionContent(mySub?.content || '');
                      }}
                      className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold text-xs transition"
                    >
                      {mySub ? 'ویرایش یا مشاهده پاسخ' : 'ارسال پاسخ تکلیف'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Student Personal Tasks */}
      {(activeTab === 'tasks' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">تسک‌های محوله از سوی مشاور و کادر</h3>
          </div>
          <div className="p-5 space-y-2">
            {tasks.map((t) => (
              <div key={t.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800">{t.title}</span>
                  {t.description && <p className="text-slate-500 text-[11px] mt-0.5">{t.description}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <select
                    value={t.status}
                    onChange={(e) => handleUpdateTaskStatus(t.id, e.target.value)}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="TODO">در انتظار انجام</option>
                    <option value="IN_PROGRESS">در حال انجام</option>
                    <option value="COMPLETED">انجام شد</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Student Exams View */}
      {activeTab === 'exams' && (
        <StudentExamView />
      )}

      {/* Student Analytics View (Phase 9.3) */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Analytics Hero Card */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-700/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <TrendingUp className="w-6 h-6 text-indigo-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <span>کارنامه و ارزیابی جامع آموزشی من</span>
                    <span className="px-2 py-0.5 bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded-full text-[10px] font-mono">
                      Phase 9.3 Engine
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    تحلیل دقیق عملکرد در آزمون‌ها، تکالیف، ساعات مطالعه و انطباق با برنامه مشاور
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 flex items-center gap-2 text-xs font-bold">
                  <span className="text-slate-300 text-[11px]">روند ۳۰ روز اخیر:</span>
                  {analyticsData?.trend?.status === 'IMPROVING' && (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <span>صعودی</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  )}
                  {analyticsData?.trend?.status === 'STABLE' && (
                    <span className="text-blue-300 flex items-center gap-1">
                      <span>باثبات</span>
                      <Minus className="w-3.5 h-3.5" />
                    </span>
                  )}
                  {analyticsData?.trend?.status === 'DECLINING' && (
                    <span className="text-rose-400 flex items-center gap-1">
                      <span>کاهشی</span>
                      <ArrowDownRight className="w-4 h-4" />
                    </span>
                  )}
                  {analyticsData?.trend?.status === 'NO_DATA' && <span className="text-slate-400">داده ناکافی</span>}
                </div>

                <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                  analyticsData?.attention?.status === 'NEEDS_ATTENTION'
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                    : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                }`}>
                  {analyticsData?.attention?.status === 'NEEDS_ATTENTION' ? (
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

            {analyticsData?.attention?.status === 'NEEDS_ATTENTION' && analyticsData?.attention?.reasons?.length > 0 && (
              <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-xl text-xs space-y-1">
                <span className="font-bold text-rose-300 block">موارد نیازمند توجه و اصلاح:</span>
                <ul className="list-disc list-inside text-rose-200 text-[11px] space-y-0.5">
                  {analyticsData.attention.reasons.map((r: string, i: number) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatsCard
              title="معدل آزمون‌های من"
              value={analyticsData?.overall?.averageExamScore !== null ? `${analyticsData?.overall?.averageExamScore} از ۲۰` : 'بدون نمره'}
              subtitle={`${analyticsData?.overall?.passedExams || 0} آزمون قبول‌شده`}
              icon={<TrendingUp className="w-5 h-5" />}
              color="emerald"
            />
            <StatsCard
              title="درصد قبولی آزمون‌ها"
              value={analyticsData?.overall?.examPassRate !== null ? `${analyticsData?.overall?.examPassRate}%` : '—'}
              subtitle={`${analyticsData?.overall?.completedExams || 0} آزمون تکمیل‌شده`}
              icon={<CheckCircle2 className="w-5 h-5" />}
              color="blue"
            />
            <StatsCard
              title="نرخ تحویل تکالیف"
              value={`${analyticsData?.overall?.assignmentCompletionRate || 0}%`}
              subtitle={`${analyticsData?.overall?.submittedAssignments || 0} از ${analyticsData?.overall?.totalAssignments || 0} تکلیف`}
              icon={<BookOpen className="w-5 h-5" />}
              color="purple"
            />
            <StatsCard
              title="مجموع ساعات مطالعه"
              value={`${analyticsData?.overall?.totalStudyHours || 0} ساعت`}
              subtitle={`${analyticsData?.overall?.workReportCount || 0} گزارش ثبت‌شده`}
              icon={<Clock className="w-5 h-5" />}
              color="amber"
            />
          </div>

          {/* Performance Comparison / Summary */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-600" />
              <span>مقایسه تطبیقی مطالعه و پیشرفت درسی (Performance Comparison)</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-bold block">تحقق برنامه مطالعاتی</span>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-teal-500 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, analyticsData?.performanceSummary?.studyPlanCompletionRate || 0)}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-teal-600 font-mono block text-left">
                  {analyticsData?.performanceSummary?.studyPlanCompletionRate || 0}%
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-bold block">ساعات مطالعه مفید</span>
                <span className="text-base font-black text-purple-600 block">
                  {analyticsData?.performanceSummary?.studyHours || 0} ساعت
                </span>
                <span className="text-[10px] text-slate-400 block">
                  {analyticsData?.performanceSummary?.studyMinutes || 0} دقیقه مفید
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-bold block">میانگین آزمون‌ها</span>
                <span className="text-base font-black text-brand-600 block">
                  {analyticsData?.performanceSummary?.examAverage !== null ? `${analyticsData?.performanceSummary?.examAverage} از ۲۰` : 'بدون آزمون'}
                </span>
                <span className="text-[10px] text-slate-400 block">نمره تراز شده</span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-bold block">نرخ تحویل تکالیف</span>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-500 h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, analyticsData?.performanceSummary?.assignmentCompletion || 0)}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-indigo-600 font-mono block text-left">
                  {analyticsData?.performanceSummary?.assignmentCompletion || 0}%
                </span>
              </div>
            </div>
          </div>

          {/* Courses Performance Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">عملکرد تفکیکی دروس من</h4>
                <p className="text-xs text-slate-400 mt-0.5">بررسی نمرات، تکالیف و ساعات مطالعه به ازای هر عنوان درسی</p>
              </div>
              <button
                type="button"
                onClick={() => setIsStudent360Open(true)}
                className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>مشاهده پرونده جامع ۳۶۰°</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[640px]">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">نام درس</th>
                    <th className="p-3.5">تعداد آزمون</th>
                    <th className="p-3.5">میانگین آزمون</th>
                    <th className="p-3.5">درصد قبولی</th>
                    <th className="p-3.5">تکالیف درسی</th>
                    <th className="p-3.5">میانگین تکالیف</th>
                    <th className="p-3.5">زمان مطالعه</th>
                    <th className="p-3.5">سطح پیشرفت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {coursesAnalytics.map((c: any) => (
                    <tr key={c.courseId} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">{c.courseTitle}</td>
                      <td className="p-3.5 text-slate-500">{c.examCount} آزمون</td>
                      <td className="p-3.5 font-bold text-brand-600">
                        {c.averageExamScore !== null ? `${c.averageExamScore}` : '—'}
                      </td>
                      <td className="p-3.5 font-bold text-emerald-600">
                        {c.examPassRate !== null ? `${c.examPassRate}%` : '—'}
                      </td>
                      <td className="p-3.5 text-slate-500">{c.assignmentCount} مورد</td>
                      <td className="p-3.5 font-bold text-indigo-600">
                        {c.averageAssignmentScore !== null ? `${c.averageAssignmentScore}` : '—'}
                      </td>
                      <td className="p-3.5 font-bold text-purple-600">{c.studyMinutes} د</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.compositePerformance === 'EXCELLENT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.compositePerformance === 'GOOD'
                            ? 'bg-blue-100 text-blue-800'
                            : c.compositePerformance === 'NEEDS_IMPROVEMENT'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {c.compositePerformance === 'EXCELLENT' ? 'عالی' :
                           c.compositePerformance === 'GOOD' ? 'مطلوب' :
                           c.compositePerformance === 'NEEDS_IMPROVEMENT' ? 'نیازمند تقویت' : 'بدون ارزیابی'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {coursesAnalytics.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-slate-400">
                        اطلاعات درسی ثبت نشده است.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Timetable View (Phase 10) */}
      {activeTab === 'timetable' && (
        <TimetableManagementView />
      )}

      {/* Unified Calendar View (Phase 10) */}
      {activeTab === 'calendar' && (
        <CalendarView />
      )}

      {/* Attendance Report View (Phase 10) */}
      {activeTab === 'attendance' && (
        <StudentAttendanceView />
      )}

      {/* Enrolled LMS Courses (Phase 14) */}
      {activeTab === 'lms' && (
        <LmsWorkspaceView userRole="STUDENT" />
      )}

      <Modal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} title="ثبت سریع گزارش کار روزانه (سریع و آسان)">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleCreateReport} className="space-y-4 text-xs">
          {quickReport.studyPlanItemId && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>این گزارش به فعالیت انتخابی از برنامه درسی متصل شده و پس از ثبت، وضعیت آن خودکار «تکمیل‌شده» خواهد شد.</span>
            </div>
          )}

          {/* Study Date Selection (Today / Yesterday / Custom) */}
          <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
            <span className="font-bold text-slate-700 text-xs">تاریخ مطالعه:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setQuickReport((prev) => ({ ...prev, date: new Date().toISOString().split('T')[0] }))}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                  quickReport.date === new Date().toISOString().split('T')[0]
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                امروز
              </button>
              <button
                type="button"
                onClick={() => {
                  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
                  setQuickReport((prev) => ({ ...prev, date: yesterday }));
                }}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                  quickReport.date === new Date(Date.now() - 86400000).toISOString().split('T')[0]
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                دیروز
              </button>
              <input
                type="date"
                value={quickReport.date || new Date().toISOString().split('T')[0]}
                onChange={(e) => setQuickReport((prev) => ({ ...prev, date: e.target.value }))}
                className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-700"
              />
            </div>
          </div>

          {/* 1-Click Preset Buttons */}
          <div>
            <label className="block font-bold text-slate-600 mb-1.5">انتخاب سریع فعالیت (۱ کلیک):</label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { title: 'حل ۵۰ تست حسابان', dur: 75 },
                { title: 'مطالعه مفهومی فیزیک', dur: 60 },
                { title: 'خلاصه‌نویسی شیمی', dur: 45 },
                { title: 'حل تمرین‌های هندسه', dur: 80 },
              ].map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPresetActivity(preset.title, preset.dur)}
                  className="px-2.5 py-1 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-lg font-medium text-[11px] transition"
                >
                  ⚡ {preset.title} ({preset.dur} د)
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان فعالیت یا مبحث مطالعه</label>
            <input
              type="text"
              required
              value={quickReport.activity}
              onChange={(e) => setQuickReport({ ...quickReport, activity: e.target.value })}
              placeholder="مثال: تست‌زنی مبحث تابع و حد ریاضی"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">ساعت شروع</label>
              <input
                type="text"
                value={quickReport.startTime}
                onChange={(e) => handleTimeChange('start', e.target.value)}
                placeholder="16:00"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-center"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">ساعت پایان</label>
              <input
                type="text"
                value={quickReport.endTime}
                onChange={(e) => handleTimeChange('end', e.target.value)}
                placeholder="17:30"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-center"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">مدت زمان (دقیقه)</label>
              <input
                type="number"
                min="1"
                required
                value={quickReport.durationMinutes}
                onChange={(e) => setQuickReport({ ...quickReport, durationMinutes: parseInt(e.target.value) || 30 })}
                className="w-full px-3 py-2 bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 rounded-xl text-center"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">یادداشت یا میزان رضایت</label>
            <input
              type="text"
              value={quickReport.notes}
              onChange={(e) => setQuickReport({ ...quickReport, notes: e.target.value })}
              placeholder="تمرکز عالی بود / ۳۰ تست درست و ۵ تست غلط داشتم..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-xl shadow-sm transition"
          >
            ثبت آنی گزارش در پرونده تحصیلی
          </button>
        </form>
      </Modal>

      {/* Submit Homework Modal */}
      <Modal isOpen={!!selectedAssignment} onClose={() => setSelectedAssignment(null)} title="ارسال پاسخ تکلیف درسی">
        <form onSubmit={handleSubmitHomework} className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-800">{selectedAssignment?.title}</span>
            <p className="text-slate-600 mt-1">{selectedAssignment?.description}</p>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">متن پاسخ یا توضیحات حل تمرین</label>
            <textarea
              rows={4}
              required
              value={submissionContent}
              onChange={(e) => setSubmissionContent(e.target.value)}
              placeholder="پاسخ تمرین‌ها نوشته شد. سوال ۴ از روش تغییر متغیر حل گردید..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition flex items-center justify-center gap-2">
            <Send className="w-4 h-4" />
            <span>ارسال پاسخ برای دبیر</span>
          </button>
        </form>
      </Modal>

      <Student360Drawer
        isOpen={isStudent360Open}
        onClose={() => setIsStudent360Open(false)}
        studentId="me"
      />

      <ChatConsultationModal
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
      />
    </div>
  );
}
