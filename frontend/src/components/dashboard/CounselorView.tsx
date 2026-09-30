'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { StudyPlan, WorkReport, User, Task, TaskPriority } from '../../types';
import { StatsCard } from '../ui/StatsCard';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { DashboardSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { PersianDatePicker } from '../ui/PersianDatePicker';
import {
  GraduationCap,
  CalendarCheck,
  FileSpreadsheet,
  CheckSquare,
  Plus,
  Clock,
  BookOpen,
  Calendar,
  CheckCircle2,
  Trash2,
  Edit2,
  Sparkles,
  AlertCircle,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BarChart3,
  Filter,
  RotateCw,
  Search,
  MessagesSquare,
} from 'lucide-react';
import { formatDate, getPersianDayName, translatePriority, translateWorkReportStatus, translateTaskStatus } from '../../lib/utils';
import { ExamManagementView } from './ExamManagementView';
import { Student360Drawer } from './Student360Drawer';
import { CounselorPlanningDrawer } from './CounselorPlanningDrawer';
import { CalendarView } from './CalendarView';
import { AttendanceManagementView } from './AttendanceManagementView';
import { ChatConsultationModal } from '../chat/ChatConsultationModal';

interface PlanItemForm {
  title: string;
  subject: string;
  activityType: string;
  dayOfWeek: number;
  scheduledTime: string;
  durationMinutes: number;
  priority: TaskPriority;
}

export function CounselorView({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange?: (tab: string) => void;
}) {
  const [stats, setStats] = useState<any>(null);
  const [mgmtData, setMgmtData] = useState<any>(null);
  const [timeRange, setTimeRange] = useState<string>('all_time');
  const [refreshingMgmt, setRefreshingMgmt] = useState(false);
  const [counselorOverview, setCounselorOverview] = useState<any>(null);
  const [analyticsOverview, setAnalyticsOverview] = useState<any>(null);
  const [analyticsStudents, setAnalyticsStudents] = useState<any[]>([]);
  const [planningStudentId, setPlanningStudentId] = useState<string | null>(null);
  const [isPlanningDrawerOpen, setIsPlanningDrawerOpen] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);
  const [workReports, setWorkReports] = useState<WorkReport[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant?: 'destructive' | 'warning' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Student progress modal state
  const [selectedStudentProgress, setSelectedStudentProgress] = useState<any>(null);
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [progressLoading, setProgressLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'needs_attention' | 'good_progress'>('all');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [student360Id, setStudent360Id] = useState<string | null>(null);
  const [isStudent360Open, setIsStudent360Open] = useState(false);

  const openStudentProgress = async (studentProfileId: string) => {
    setProgressLoading(true);
    setIsProgressModalOpen(true);
    try {
      const data = await api.get<any>(`/dashboard/progress/${studentProfileId}`);
      setSelectedStudentProgress(data);
    } catch (err: any) {
      toast.error(err.message || 'خطا در دریافت پرونده پیشرفت');
      setIsProgressModalOpen(false);
    } finally {
      setProgressLoading(false);
    }
  };

  // New Study Plan Modal
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [newPlan, setNewPlan] = useState<{
    title: string;
    studentProfileId: string;
    startDate: string;
    endDate: string;
    notes: string;
    items: PlanItemForm[];
  }>({
    title: '',
    studentProfileId: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: '',
    items: [
      {
        title: 'مطالعه و حل تست مبحث مشتق',
        subject: 'حسابان',
        activityType: 'تست‌زنی',
        dayOfWeek: 0,
        scheduledTime: '16:00',
        durationMinutes: 75,
        priority: 'HIGH',
      },
    ],
  });

  const [formError, setFormError] = useState<string | null>(null);

  // Edit Study Plan Modal
  const [isEditPlanModalOpen, setIsEditPlanModalOpen] = useState(false);
  const [editPlan, setEditPlan] = useState({
    id: '',
    title: '',
    notes: '',
    startDate: '',
    endDate: '',
  });

  // Edit Plan Item Modal
  const [isEditItemModalOpen, setIsEditItemModalOpen] = useState(false);
  const [editItem, setEditItem] = useState({
    id: '',
    title: '',
    subject: '',
    activityType: '',
    dayOfWeek: 0,
    scheduledTime: '',
    durationMinutes: 60,
    priority: 'MEDIUM' as TaskPriority,
    isCompleted: false,
  });

  const fetchMgmtData = async (range = timeRange, isManual = false) => {
    if (isManual) setRefreshingMgmt(true);
    try {
      const params: any = {};
      if (range && range !== 'all_time') params.timeRange = range;
      const res = await api.get<any>('/dashboard/management/counselor', { params }).catch(() => null);
      setMgmtData(res);
      if (isManual) toast.success('داده‌های تحلیلی مشاور به‌روزرسانی شد');
    } catch (err: any) {
      console.error('Error fetching counselor management data', err);
    } finally {
      if (isManual) setRefreshingMgmt(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, plansData, reportsData, tasksData, usersData, overviewData, edAnalyticsOverview, edAnalyticsStudents] = await Promise.all([
        api.get<any>('/dashboard/stats'),
        api.get<StudyPlan[]>('/study-plans'),
        api.get<WorkReport[]>('/work-reports'),
        api.get<Task[]>('/tasks'),
        api.get<User[]>('/users?role=STUDENT'),
        api.get<any>('/study-plans/counselor/overview').catch(() => null),
        api.get<any>('/analytics/counselor/overview').catch(() => null),
        api.get<any>('/analytics/counselor/students').catch(() => null),
      ]);
      setStats(statsData);
      setStudyPlans(plansData);
      setWorkReports(reportsData);
      setTasks(tasksData);
      setStudents(usersData);
      setCounselorOverview(overviewData);
      setAnalyticsOverview(edAnalyticsOverview);
      setAnalyticsStudents(edAnalyticsStudents?.items || []);
      fetchMgmtData(timeRange);

      if (usersData.length > 0 && !newPlan.studentProfileId) {
        setNewPlan((prev) => ({
          ...prev,
          studentProfileId: usersData[0].studentProfile?.id || '',
        }));
      }
    } catch (err) {
      console.error('Error fetching counselor data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchMgmtData(timeRange);
  }, [timeRange]);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/study-plans', newPlan);
      setIsPlanModalOpen(false);
      toast.success('برنامه مطالعاتی با موفقیت ثبت شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت برنامه مطالعاتی');
    }
  };

  const handleDeletePlan = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف برنامه مطالعاتی',
      message: 'آیا از حذف این برنامه مطالعاتی اطمینان دارید؟',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/study-plans/${id}`);
          toast.success('برنامه مطالعاتی با موفقیت حذف گردید');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف برنامه');
        }
      },
    });
  };

  const handleOpenEditPlan = (p: StudyPlan) => {
    setEditPlan({
      id: p.id,
      title: p.title,
      notes: p.notes || '',
      startDate: p.startDate ? new Date(p.startDate).toISOString().split('T')[0] : '',
      endDate: p.endDate ? new Date(p.endDate).toISOString().split('T')[0] : '',
    });
    setFormError(null);
    setIsEditPlanModalOpen(true);
  };

  const handleSaveEditPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/study-plans/${editPlan.id}`, {
        title: editPlan.title,
        notes: editPlan.notes,
        startDate: editPlan.startDate ? new Date(editPlan.startDate).toISOString() : undefined,
        endDate: editPlan.endDate ? new Date(editPlan.endDate).toISOString() : undefined,
      });
      setIsEditPlanModalOpen(false);
      toast.success('برنامه مطالعاتی با موفقیت به‌روزرسانی شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش برنامه مطالعاتی');
    }
  };

  const handleOpenEditItem = (item: any) => {
    setEditItem({
      id: item.id,
      title: item.title,
      subject: item.subject,
      activityType: item.activityType || 'مطالعه',
      dayOfWeek: item.dayOfWeek,
      scheduledTime: item.scheduledTime || '',
      durationMinutes: item.durationMinutes || 60,
      priority: item.priority || 'MEDIUM',
      isCompleted: item.isCompleted || false,
    });
    setFormError(null);
    setIsEditItemModalOpen(true);
  };

  const handleSaveEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/study-plans/items/${editItem.id}`, {
        title: editItem.title,
        subject: editItem.subject,
        activityType: editItem.activityType,
        dayOfWeek: Number(editItem.dayOfWeek),
        scheduledTime: editItem.scheduledTime,
        durationMinutes: Number(editItem.durationMinutes),
        priority: editItem.priority,
        isCompleted: editItem.isCompleted,
      });
      setIsEditItemModalOpen(false);
      toast.success('فعالیت مطالعاتی با موفقیت ویرایش شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش فعالیت مطالعاتی');
    }
  };

  const handleDeleteItem = (itemId: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف فعالیت مطالعاتی',
      message: 'آیا از حذف این فعالیت از برنامه مطالعاتی اطمینان دارید؟',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/study-plans/items/${itemId}`);
          toast.success('فعالیت مطالعاتی با موفقیت حذف گردید');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف فعالیت مطالعاتی');
        }
      },
    });
  };

  const handleAddItemToForm = () => {
    setNewPlan((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          title: 'مرور خلاصه مبحث و تمرین',
          subject: 'فیزیک',
          activityType: 'مطالعه',
          dayOfWeek: 1,
          scheduledTime: '17:30',
          durationMinutes: 60,
          priority: 'MEDIUM',
        },
      ],
    }));
  };

  if (loading && !stats) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          title="دانش‌آموزان تحت نظر"
          value={counselorOverview?.overview?.myStudentsCount ?? stats?.totalStudents ?? students.length ?? 0}
          icon={<GraduationCap className="w-5 h-5" />}
          color="emerald"
        />
        <StatsCard
          title="برنامه‌های درسی فعال"
          value={counselorOverview?.overview?.activePlansCount ?? stats?.activeStudyPlans ?? studyPlans.length ?? 0}
          icon={<CalendarCheck className="w-5 h-5" />}
          color="blue"
        />
        <StatsCard
          title="نیازمند پیگیری مشاور"
          value={counselorOverview?.overview?.needsAttentionCount ?? 0}
          subtitle={
            (counselorOverview?.overview?.needsAttentionCount ?? 0) > 0
              ? 'افت درصد یا غیبت مکرر'
              : 'وضعیت تحصیلی مطلوب'
          }
          icon={<AlertCircle className="w-5 h-5" />}
          color={(counselorOverview?.overview?.needsAttentionCount ?? 0) > 0 ? 'rose' : 'emerald'}
        />
        <StatsCard
          title="برنامه‌های تکمیل‌شده"
          value={counselorOverview?.overview?.completedPlansCount ?? 0}
          icon={<CheckCircle2 className="w-5 h-5" />}
          color="amber"
        />
      </div>

      {/* Consultation Chat Requests Quick Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-brand-900 rounded-2xl p-4 md:p-5 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-xs flex items-center justify-center border border-white/20">
            <MessagesSquare className="w-6 h-6 text-brand-300" />
          </div>
          <div>
            <h3 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
              <span>کارتابل گفتگوی مستقیم و مشاوره آنلاین</span>
              <span className="px-2 py-0.5 bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-full text-[10px] font-semibold">
                پیام‌رسان هوشمند
              </span>
            </h3>
            <p className="text-xs text-indigo-200 mt-0.5">
              مشاهده، پذیرش و پاسخ‌گویی به درخواست‌های گفتگوی دانش‌آموزان و اولیا جهت هدایت تحصیلی
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsChatModalOpen(true)}
          className="px-4 py-2.5 bg-white text-indigo-950 hover:bg-indigo-50 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
        >
          <MessagesSquare className="w-4 h-4 text-brand-600" />
          <span>مشاهده و مدیریت درخواست‌های چت</span>
        </button>
      </div>

      {/* Study Plans Tab */}
      {(activeTab === 'study-plans' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-base">برنامه‌ریزی مطالعاتی و هدایت تحصیلی</h3>
              <p className="text-xs text-slate-400 mt-0.5">تدوین برنامه روزانه/هفتگی اختصاصی به همراه آیتم‌های زمان‌دار</p>
            </div>
            <button
              onClick={() => {
                setFormError(null);
                setIsPlanModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>تدوین برنامه جدید برای دانش‌آموز</span>
            </button>
          </div>

          {/* Real-time Students Planning Desk (Phase 9.2) */}
          {counselorOverview?.students && counselorOverview.students.length > 0 && (
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>میز پایش و پیشرفت درسی دانش‌آموزان تحت نظر</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    محاسبه لحظه‌ای تحقق برنامه امروز، پیشرفت هفتگی و وضعیت پیگیری
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {counselorOverview.students.map((st: any) => (
                  <div
                    key={st.id}
                    className={`p-4 rounded-xl border bg-white space-y-3 transition shadow-2xs ${
                      st.needsAttention ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 text-xs">
                            {st.firstName} {st.lastName}
                          </span>
                          {st.className && (
                            <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                              {st.className}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {st.activePlan ? st.activePlan.title : 'بدون برنامه فعال'}
                        </p>
                      </div>
                      {st.needsAttention ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-100 text-rose-800 rounded-full border border-rose-200">
                          نیازمند پیگیری
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                          پیشرفت مطلوب
                        </span>
                      )}
                    </div>

                    {/* Progress bars */}
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>تحقق برنامه امروز:</span>
                        <span className="font-bold text-slate-800 font-mono">
                          {st.todayProgress.completed}/{st.todayProgress.total} (%{st.todayProgress.percentage})
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all"
                          style={{ width: `${st.todayProgress.percentage}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-slate-600 pt-1">
                        <span>پیشرفت کل هفته:</span>
                        <span className="font-bold text-blue-700 font-mono">%{st.weeklyProgress.percentage}</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full transition-all"
                          style={{ width: `${st.weeklyProgress.percentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Counters */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                      <span>عقب‌افتاده: <strong className={st.missedCount > 0 ? 'text-rose-600' : 'text-slate-700'}>{st.missedCount}</strong></span>
                      <span>در انتظار: <strong className="text-slate-700">{st.pendingCount}</strong></span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPlanningStudentId(st.id);
                          setIsPlanningDrawerOpen(true);
                        }}
                        className="flex-1 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold rounded-lg transition text-center"
                      >
                        برنامه‌ریزی و هدایت
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStudent360Id(st.id);
                          setIsStudent360Open(true);
                        }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
                        title="مشاهده پرونده ۳۶۰ درجه"
                      >
                        پرونده ۳۶۰
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-5 space-y-4">
            {studyPlans.map((p) => (
              <div key={p.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <CalendarCheck className="w-4 h-4 text-brand-600" />
                      {p.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      دانش‌آموز: <span className="font-bold text-slate-700">{p.student?.user?.firstName} {p.student?.user?.lastName}</span>
                      {p.notes && <span className="mr-3 text-slate-400">• یادداشت: {p.notes}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-mono">
                      {formatDate(p.startDate)} تا {formatDate(p.endDate)}
                    </span>
                    <button
                      onClick={() => handleOpenEditPlan(p)}
                      className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                      title="ویرایش برنامه مطالعاتی"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeletePlan(p.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="حذف برنامه"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Items timeline / table */}
                <div className="pt-2 border-t border-slate-200/80">
                  <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                    {p.items?.map((item) => {
                      const prioInfo = translatePriority(item.priority);
                      return (
                        <div
                          key={item.id}
                          className={`p-3 rounded-xl border text-xs space-y-1.5 transition ${
                            item.isCompleted ? 'bg-emerald-50/60 border-emerald-200' : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-brand-700">{getPersianDayName(item.dayOfWeek)}</span>
                            <div className="flex items-center gap-1">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${prioInfo.bg} ${prioInfo.textCol}`}>
                                {prioInfo.text}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenEditItem(item)}
                                className="p-0.5 text-slate-400 hover:text-brand-600 rounded transition"
                                title="ویرایش فعالیت"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item.id)}
                                className="p-0.5 text-slate-400 hover:text-rose-600 rounded transition"
                                title="حذف فعالیت"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <div className="font-bold text-slate-800">{item.subject}</div>
                          <div className="text-[11px] text-slate-600">{item.title}</div>
                          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                            <span className="flex items-center gap-1 font-mono">
                              <Clock className="w-3 h-3" />
                              {item.scheduledTime || '—'}
                            </span>
                            <span>{item.durationMinutes} دقیقه</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Work Reports Tab */}
      {(activeTab === 'work-reports' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">گزارش کارهای روزانه دانش‌آموزان</h3>
            <p className="text-xs text-slate-400 mt-0.5">مشاهده ساعات ثبت شده، تمرکز و کیفیت مطالعه مراجعین</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">دانش‌آموز</th>
                  <th className="p-3.5">مبحث و فعالیت</th>
                  <th className="p-3.5">بازه زمانی</th>
                  <th className="p-3.5">مدت زمان</th>
                  <th className="p-3.5">وضعیت</th>
                  <th className="p-3.5">یادداشت دانش‌آموز</th>
                  <th className="p-3.5">تاریخ ثبت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workReports.map((r) => {
                  const statusInfo = translateWorkReportStatus(r.status);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">
                        {r.student?.user ? `${r.student.user.firstName} ${r.student.user.lastName}` : 'دانش‌آموز'}
                      </td>
                      <td className="p-3.5 font-medium text-slate-700">{r.activity}</td>
                      <td className="p-3.5 font-mono text-slate-500" dir="ltr">{r.startTime} - {r.endTime}</td>
                      <td className="p-3.5 font-bold text-brand-600">{r.durationMinutes} دقیقه</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.bg} ${statusInfo.textCol}`}>
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500 max-w-xs truncate">{r.notes || r.description || '—'}</td>
                      <td className="p-3.5 text-slate-400">{formatDate(r.reportDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Students Tab */}
      {activeTab === 'students' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-base">فهرست دانش‌آموزان تحت پوشش هدایت تحصیلی</h3>
              <p className="text-xs text-slate-400 mt-0.5">پایش مستمر پیشرفت تحصیلی و مشاوره‌ای (v1.0.1)</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <input
                  type="text"
                  placeholder="جستجوی نام دانش‌آموز..."
                  value={studentSearchQuery}
                  onChange={(e) => setStudentSearchQuery(e.target.value)}
                  className="pr-8 pl-3 py-1 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-500 w-44"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2" />
              </div>
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                  filterStatus === 'all'
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                همه ({students.length})
              </button>
              <button
                onClick={() => setFilterStatus('needs_attention')}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                  filterStatus === 'needs_attention'
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                نیازمند توجه ({stats?.studentsNeedingAttention || 0})
              </button>
              <button
                onClick={() => setFilterStatus('good_progress')}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                  filterStatus === 'good_progress'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                پیشرفت مطلوب
              </button>
            </div>
          </div>
          <div className="p-5 grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {students
              .filter((st) => {
                if (studentSearchQuery) {
                  const q = studentSearchQuery.toLowerCase().trim();
                  const name = `${st.firstName} ${st.lastName}`.toLowerCase();
                  const code = st.nationalCode || '';
                  if (!name.includes(q) && !code.includes(q)) return false;
                }
                const statInfo = stats?.studentsList?.find((s: any) => s.id === st.studentProfile?.id);
                if (filterStatus === 'needs_attention') return statInfo?.needsAttention;
                if (filterStatus === 'good_progress') return statInfo && !statInfo.needsAttention;
                return true;
              })
              .map((st) => {
                const statInfo = stats?.studentsList?.find((s: any) => s.id === st.studentProfile?.id);
                const isNeedsAttention = statInfo?.needsAttention;
                return (
                  <div key={st.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 text-xs flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-sm">
                          {st.firstName} {st.lastName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isNeedsAttention
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {isNeedsAttention ? 'نیازمند توجه' : 'پیشرفت مطلوب'}
                        </span>
                      </div>
                      <div className="text-slate-500">شماره دانش‌آموزی: {st.studentProfile?.studentNumber || '—'}</div>
                      <div className="text-slate-500">پایه: {st.studentProfile?.gradeLevel} • رشته: {st.studentProfile?.major}</div>
                      {statInfo && (
                        <div className="text-[11px] text-slate-500 pt-1">
                          گزارش امروز: {statInfo.hasReportToday ? '✅ ثبت شده' : '❌ ثبت نشده'}
                        </div>
                      )}
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
                      <button
                        onClick={() => {
                          setStudent360Id(st.studentProfile?.id || st.id);
                          setIsStudent360Open(true);
                        }}
                        className="w-full py-1.5 px-3 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold rounded-xl transition text-center text-xs shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        مشاهده پرونده جامع (360°)
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Counselor Exam Results View */}
      {activeTab === 'exams' && (
        <ExamManagementView userRole="COUNSELOR" />
      )}

      {/* Counselor Analytics Dashboard (Phase 9.3) */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Hero Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-700/60 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                <TrendingUp className="w-6 h-6 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <span>میز ارزیابی و پایش پیشرفت تحصیلی دانش‌آموزان</span>
                  <span className="px-2 py-0.5 bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded-full text-[10px] font-mono">
                    Phase 9.3 Analytics
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  پایش تطبیقی وضعیت دانش‌آموزان، روند ۳۰ روز اخیر و بررسی شاخص‌های نیازمند پیگیری مشاور طبق قواعد سامانه
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="px-3.5 py-2 bg-rose-500/20 border border-rose-400/40 rounded-xl text-xs font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>{analyticsOverview?.overview?.needsAttentionCount || 0} دانش‌آموز نیازمند پیگیری (قاعده‌محور)</span>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <Filter className="w-4 h-4 text-brand-600" />
                <span>بازه زمانی تحلیل:</span>
              </div>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="all_time">همه زمان‌ها (کل)</option>
                <option value="today">امروز</option>
                <option value="this_week">هفته جاری (۷ روز گذشته)</option>
                <option value="this_month">ماه جاری (۳۰ روز گذشته)</option>
              </select>
            </div>

            <button
              onClick={() => fetchMgmtData(timeRange, true)}
              disabled={refreshingMgmt}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${refreshingMgmt ? 'animate-spin' : ''}`} />
              <span>به‌روزرسانی شاخص‌ها</span>
            </button>
          </div>

          {/* Overview Metrics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatsCard
              title="دانش‌آموزان تحت نظر"
              value={mgmtData?.kpis?.myStudentsCount || analyticsOverview?.overview?.myStudentsCount || students.length}
              subtitle="کل مراجعین هدایت تحصیلی"
              icon={<GraduationCap className="w-5 h-5" />}
              color="emerald"
            />
            <StatsCard
              title="میانگین نمرات آزمون‌ها"
              value={analyticsOverview?.overview?.averageExamScore !== null ? `${analyticsOverview?.overview?.averageExamScore} از ۲۰` : 'بدون آزمون'}
              subtitle={`درصد قبولی: ${analyticsOverview?.overview?.averagePassRate !== null ? `${analyticsOverview?.overview?.averagePassRate}%` : '—'}`}
              icon={<CheckCircle2 className="w-5 h-5" />}
              color="blue"
            />
            <StatsCard
              title="تحقق برنامه‌های مطالعاتی"
              value={mgmtData?.kpis?.studyPlanCompletionRate !== 'N/A' && mgmtData?.kpis?.studyPlanCompletionRate !== undefined ? `${mgmtData.kpis.studyPlanCompletionRate}%` : `${analyticsOverview?.overview?.studyPlanCompletion || 0}%`}
              subtitle={`${mgmtData?.kpis?.activeStudyPlansCount || 0} برنامه فعال`}
              icon={<CalendarCheck className="w-5 h-5" />}
              color="purple"
            />
            <StatsCard
              title="مجموع ساعات مطالعه"
              value={`${mgmtData?.kpis?.totalStudyHours || analyticsOverview?.overview?.averageStudyHours || 0} ساعت`}
              subtitle={`${mgmtData?.kpis?.pendingWorkReportsCount || 0} گزارش در انتظار`}
              icon={<Clock className="w-5 h-5" />}
              color="amber"
            />
          </div>

          {/* Study Plan Status Distribution Breakdown */}
          {mgmtData?.charts?.studyPlanStatusDistribution && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-brand-600" />
                  <span>توزیع وضعیت فعالیت‌های مطالعاتی دانش‌آموزان تحت پوشش</span>
                </h4>
                <span className="text-xs font-mono font-bold text-slate-500">
                  نرخ کلی تحقق: {mgmtData?.kpis?.studyPlanCompletionRate !== 'N/A' ? `${mgmtData.kpis.studyPlanCompletionRate}%` : '—'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl text-center">
                  <div className="text-emerald-700 font-bold mb-1">تکمیل‌شده (Completed)</div>
                  <div className="font-mono text-base font-black text-emerald-800">
                    {mgmtData.charts.studyPlanStatusDistribution.COMPLETED || 0}
                  </div>
                </div>
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-center">
                  <div className="text-blue-700 font-bold mb-1">در حال مطالعه (In Progress)</div>
                  <div className="font-mono text-base font-black text-blue-800">
                    {mgmtData.charts.studyPlanStatusDistribution.IN_PROGRESS || 0}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center">
                  <div className="text-slate-600 font-bold mb-1">در نوبت انجام (Todo)</div>
                  <div className="font-mono text-base font-black text-slate-700">
                    {mgmtData.charts.studyPlanStatusDistribution.TODO || 0}
                  </div>
                </div>
                <div className="p-3 bg-rose-50/70 border border-rose-100 rounded-xl text-center">
                  <div className="text-rose-700 font-bold mb-1">عقب‌افتاده (Missed)</div>
                  <div className="font-mono text-base font-black text-rose-800">
                    {mgmtData.charts.studyPlanStatusDistribution.MISSED || 0}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Detailed Students Monitoring Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">وضعیت تحلیلی دانش‌آموزان تحت پوشش مشاور</h4>
                <p className="text-xs text-slate-400 mt-0.5">تفکیک شاخص‌ها، روند ۳۰ روزه و دلایل اعلام وضعیت نیازمند پیگیری</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                    filterStatus === 'all' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  همه ({analyticsStudents.length})
                </button>
                <button
                  onClick={() => setFilterStatus('needs_attention')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                    filterStatus === 'needs_attention' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  نیازمند پیگیری ({analyticsStudents.filter((s) => s.needsAttention).length})
                </button>
                <button
                  onClick={() => setFilterStatus('good_progress')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                    filterStatus === 'good_progress' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  وضعیت عادی ({analyticsStudents.filter((s) => !s.needsAttention).length})
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[700px]">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">دانش‌آموز</th>
                    <th className="p-3.5">وضعیت پایش (قاعده‌محور)</th>
                    <th className="p-3.5">روند رشد (۳۰ روز)</th>
                    <th className="p-3.5">معدل آزمون‌ها</th>
                    <th className="p-3.5">درصد قبولی</th>
                    <th className="p-3.5">تکمیل تکالیف</th>
                    <th className="p-3.5">تحقق برنامه</th>
                    <th className="p-3.5">ساعات مطالعه</th>
                    <th className="p-3.5">اقدام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analyticsStudents
                    .filter((s) => {
                      if (filterStatus === 'needs_attention') return s.needsAttention;
                      if (filterStatus === 'good_progress') return !s.needsAttention;
                      return true;
                    })
                    .map((s) => (
                      <tr key={s.studentId} className="hover:bg-slate-50/70 transition">
                        <td className="p-3.5 font-bold text-slate-800">
                          <div>{s.studentName}</div>
                          <div className="text-[10px] text-slate-400 font-normal">
                            پایه {s.gradeLevel} {s.major ? `• ${s.major}` : ''}
                          </div>
                        </td>
                        <td className="p-3.5">
                          {s.needsAttention ? (
                            <div className="space-y-1">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                نیازمند پیگیری
                              </span>
                              {s.attentionReasons?.length > 0 && (
                                <div className="text-[10px] text-rose-600 max-w-xs">
                                  {s.attentionReasons.join('، ')}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              وضعیت عادی
                            </span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 inline-flex items-center gap-1">
                            {s.trendStatus === 'IMPROVING' && <><span>صعودی</span><ArrowUpRight className="w-3 h-3 text-emerald-600" /></>}
                            {s.trendStatus === 'STABLE' && <><span>باثبات</span><Minus className="w-3.5 h-3.5 text-blue-600" /></>}
                            {s.trendStatus === 'DECLINING' && <><span>کاهشی</span><ArrowDownRight className="w-3 h-3 text-rose-600" /></>}
                            {s.trendStatus === 'NO_DATA' && <span>داده ناکافی</span>}
                          </span>
                        </td>
                        <td className="p-3.5 font-bold text-brand-600 font-mono">
                          {s.averageExamScore !== null ? `${s.averageExamScore}` : '—'}
                        </td>
                        <td className="p-3.5 font-bold text-emerald-600 font-mono">
                          {s.examPassRate !== null ? `${s.examPassRate}%` : '—'}
                        </td>
                        <td className="p-3.5 font-mono text-indigo-600 font-bold">
                          {s.assignmentCompletionRate}%
                        </td>
                        <td className="p-3.5 font-mono text-teal-600 font-bold">
                          {s.studyPlanCompletionRate}%
                        </td>
                        <td className="p-3.5 font-mono text-purple-600 font-bold">
                          {s.totalStudyHours}h
                        </td>
                        <td className="p-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              setStudent360Id(s.studentProfileId || s.studentId);
                              setIsStudent360Open(true);
                            }}
                            className="px-2.5 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold rounded-lg text-xs transition flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>پرونده ۳۶۰°</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  {analyticsStudents.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-400">
                        دانش‌آموزی به شما منتسب نشده است.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Unified Calendar (Phase 10) */}
      {activeTab === 'calendar' && (
        <CalendarView />
      )}

      {/* Attendance Monitoring (Phase 10) */}
      {activeTab === 'attendance' && (
        <AttendanceManagementView />
      )}

      {/* Tasks Tab */}
      {activeTab === 'tasks' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-base">کارتابل تسک‌ها و وظایف پیگیری</h3>
              <p className="text-xs text-slate-400 mt-0.5">مشاهده وظایف ارجاع‌شده جهت مشاوره و پیگیری دانش‌آموزان</p>
            </div>
            <div className="px-3 py-1 bg-brand-50 text-brand-700 text-xs font-bold rounded-lg border border-brand-200">
              {tasks.length} تسک فعال
            </div>
          </div>
          <div className="p-5">
            {tasks.length === 0 ? (
              <EmptyState
                icon={<CheckSquare className="w-10 h-10 text-slate-400" />}
                title="هیچ تسکی وجود ندارد"
                description="در حال حاضر هیچ وظیفه‌ای برای شما ثبت نشده است."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {tasks.map((task) => (
                  <div key={task.id} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition shadow-2xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-slate-800 text-sm">{task.title}</h4>
                      <StatusBadge status={task.status} label={translateTaskStatus(task.status).text} />
                    </div>
                    {task.description && (
                      <p className="text-xs text-slate-500 line-clamp-2">{task.description}</p>
                    )}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span>اولویت: {translatePriority(task.priority).text}</span>
                      {task.dueDate && <span>مهلت: {formatDate(task.dueDate)}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Study Plan Modal */}
      <Modal isOpen={isPlanModalOpen} onClose={() => setIsPlanModalOpen(false)} title="تدوین برنامه مطالعاتی جدید" maxWidth="xl">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleCreatePlan} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">انتخاب دانش‌آموز</label>
            <select
              value={newPlan.studentProfileId}
              onChange={(e) => setNewPlan({ ...newPlan, studentProfileId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {students.map((s) => (
                <option key={s.studentProfile?.id || s.id} value={s.studentProfile?.id}>
                  {s.firstName} {s.lastName} (پایه {s.studentProfile?.gradeLevel || 'یازدهم'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان برنامه</label>
            <input
              type="text"
              required
              value={newPlan.title}
              onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })}
              placeholder="مثال: برنامه تثبیت مباحث مشتق و مثلثات هفته اول مهر"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* Quick Template Presets */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
            <span className="block font-bold text-slate-700 text-[11px]">قالب‌های آماده هوشمند برنامه (تکمیل خودکار دروس):</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setNewPlan((prev) => ({
                    ...prev,
                    title: 'برنامه راهبردی کنکور - رشته ریاضی و فیزیک',
                    notes: 'تمرکز بر تست‌زنی مباحث حسابان و فیزیک پایه',
                    items: [
                      { title: 'مطالعه و تست مبحث مشتق و کاربرد مشتق', subject: 'حسابان', activityType: 'تست‌زنی', dayOfWeek: 0, scheduledTime: '16:00', durationMinutes: 90, priority: 'HIGH' },
                      { title: 'حل مسائل دینامیک و حرکت‌شناسی', subject: 'فیزیک', activityType: 'حل تمرین', dayOfWeek: 1, scheduledTime: '17:30', durationMinutes: 90, priority: 'HIGH' },
                      { title: 'تست تعادل‌های شیمیایی و اسید و باز', subject: 'شیمی', activityType: 'تست‌زنی', dayOfWeek: 2, scheduledTime: '16:00', durationMinutes: 75, priority: 'MEDIUM' },
                      { title: 'مرور و حل تست هندسه تحلیلی', subject: 'هندسه', activityType: 'مرور', dayOfWeek: 3, scheduledTime: '18:00', durationMinutes: 60, priority: 'MEDIUM' },
                    ],
                  }));
                }}
                className="px-2.5 py-1 bg-white hover:bg-brand-50 border border-slate-200 text-slate-700 hover:text-brand-600 rounded-lg font-bold text-[11px] transition shadow-2xs"
              >
                📐 رشته ریاضی
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewPlan((prev) => ({
                    ...prev,
                    title: 'برنامه جامع مطالعاتی - رشته علوم تجربی',
                    notes: 'برنامه‌ریزی فشرده زیست‌شناسی و شیمی',
                    items: [
                      { title: 'مطالعه مفهومی ژنتیک و حل تست ترکیبی', subject: 'زیست‌شناسی', activityType: 'تست‌زنی', dayOfWeek: 0, scheduledTime: '16:00', durationMinutes: 100, priority: 'HIGH' },
                      { title: 'مباحث شیمی آلی و استوکیومتری', subject: 'شیمی', activityType: 'حل مسئله', dayOfWeek: 1, scheduledTime: '17:00', durationMinutes: 80, priority: 'HIGH' },
                      { title: 'الکتریسیته ساکن و جاری', subject: 'فیزیک', activityType: 'تمرین', dayOfWeek: 2, scheduledTime: '16:00', durationMinutes: 75, priority: 'MEDIUM' },
                      { title: 'تست‌زنی تابع و مثلثات', subject: 'ریاضی تجربی', activityType: 'تست‌زنی', dayOfWeek: 3, scheduledTime: '18:00', durationMinutes: 75, priority: 'MEDIUM' },
                    ],
                  }));
                }}
                className="px-2.5 py-1 bg-white hover:bg-brand-50 border border-slate-200 text-slate-700 hover:text-brand-600 rounded-lg font-bold text-[11px] transition shadow-2xs"
              >
                🔬 رشته تجربی
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewPlan((prev) => ({
                    ...prev,
                    title: 'برنامه هفتگی رشته ادبیات و علوم انسانی',
                    notes: 'مرور دروس اختصاصی و فنون ادبی',
                    items: [
                      { title: 'مطالعه و مرور عروض و قافیه', subject: 'علوم و فنون ادبی', activityType: 'مطالعه', dayOfWeek: 0, scheduledTime: '16:00', durationMinutes: 75, priority: 'HIGH' },
                      { title: 'منطق و فلسفه کاربردی', subject: 'فلسفه و منطق', activityType: 'تست‌زنی', dayOfWeek: 1, scheduledTime: '17:30', durationMinutes: 75, priority: 'HIGH' },
                      { title: 'ترجمه و درک مطلب عربی تخصصی', subject: 'عربی اختصاصی', activityType: 'حل تمرین', dayOfWeek: 2, scheduledTime: '16:00', durationMinutes: 60, priority: 'MEDIUM' },
                      { title: 'مرور جامعه‌شناسی و تاریخ معاصر', subject: 'جامعه‌شناسی', activityType: 'خلاصه‌نویسی', dayOfWeek: 3, scheduledTime: '17:30', durationMinutes: 60, priority: 'MEDIUM' },
                    ],
                  }));
                }}
                className="px-2.5 py-1 bg-white hover:bg-brand-50 border border-slate-200 text-slate-700 hover:text-brand-600 rounded-lg font-bold text-[11px] transition shadow-2xs"
              >
                📚 رشته انسانی
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PersianDatePicker
              label="تاریخ شروع (شمسی)"
              required
              value={newPlan.startDate}
              onChange={(val) => setNewPlan({ ...newPlan, startDate: val })}
              placeholder="مثال: ۱۴۰۵/۰۷/۰۱"
            />
            <PersianDatePicker
              label="تاریخ پایان (شمسی)"
              required
              value={newPlan.endDate}
              onChange={(val) => setNewPlan({ ...newPlan, endDate: val })}
              placeholder="مثال: ۱۴۰۵/۰۷/۱۵"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">یادداشت مشاور</label>
            <textarea
              rows={2}
              value={newPlan.notes}
              onChange={(e) => setNewPlan({ ...newPlan, notes: e.target.value })}
              placeholder="توصیه‌های انگیزشی، ساعت خواب و نکات راهبردی..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* Plan items */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">آیتم‌های برنامه روزانه:</span>
              <button
                type="button"
                onClick={handleAddItemToForm}
                className="text-brand-600 hover:text-brand-800 font-bold flex items-center gap-1 text-[11px]"
              >
                <Plus className="w-3.5 h-3.5" />
                افزودن تسک دیگر
              </button>
            </div>
            {newPlan.items.map((it, idx) => (
              <div key={idx} className="p-2.5 bg-white rounded-lg border border-slate-200 grid grid-cols-5 gap-2 items-center">
                <select
                  value={it.dayOfWeek}
                  onChange={(e) => {
                    const newItems = [...newPlan.items];
                    newItems[idx].dayOfWeek = parseInt(e.target.value);
                    setNewPlan({ ...newPlan, items: newItems });
                  }}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-[11px]"
                >
                  <option value={0}>شنبه</option>
                  <option value={1}>یکشنبه</option>
                  <option value={2}>دوشنبه</option>
                  <option value={3}>سه‌شنبه</option>
                  <option value={4}>چهارشنبه</option>
                  <option value={5}>پنج‌شنبه</option>
                  <option value={6}>جمعه</option>
                </select>
                <input
                  type="text"
                  placeholder="نام درس"
                  value={it.subject}
                  onChange={(e) => {
                    const newItems = [...newPlan.items];
                    newItems[idx].subject = e.target.value;
                    setNewPlan({ ...newPlan, items: newItems });
                  }}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-[11px]"
                />
                <input
                  type="text"
                  placeholder="مبحث و فعالیت"
                  value={it.title}
                  onChange={(e) => {
                    const newItems = [...newPlan.items];
                    newItems[idx].title = e.target.value;
                    setNewPlan({ ...newPlan, items: newItems });
                  }}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-[11px]"
                />
                <input
                  type="text"
                  placeholder="16:30"
                  value={it.scheduledTime}
                  onChange={(e) => {
                    const newItems = [...newPlan.items];
                    newItems[idx].scheduledTime = e.target.value;
                    setNewPlan({ ...newPlan, items: newItems });
                  }}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-[11px] font-mono"
                />
                <input
                  type="number"
                  placeholder="دقیقه"
                  value={it.durationMinutes}
                  onChange={(e) => {
                    const newItems = [...newPlan.items];
                    newItems[idx].durationMinutes = parseInt(e.target.value) || 60;
                    setNewPlan({ ...newPlan, items: newItems });
                  }}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-[11px]"
                />
              </div>
            ))}
          </div>

          <button type="submit" className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-sm transition">
            ثبت نهایی و انتشار برای دانش‌آموز
          </button>
        </form>
      </Modal>

      {/* Student Progress Dossier Modal (v1.0.1) */}
      <Modal
        isOpen={isProgressModalOpen}
        onClose={() => setIsProgressModalOpen(false)}
        title="پرونده جامع پیشرفت تحصیلی و مشاوره‌ای (v1.0.1)"
        maxWidth="lg"
      >
        {progressLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-slate-500 font-medium">در حال تحلیل و تجمیع داده‌های واقعی دیتابیس...</p>
          </div>
        ) : selectedStudentProgress ? (
          <div className="space-y-5 text-xs">
            {/* Student Header */}
            <div className="p-4 bg-gradient-to-r from-slate-900 to-brand-950 text-white rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-black text-base text-white">{selectedStudentProgress.student.name}</h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  پایه {selectedStudentProgress.student.gradeLevel} • رشته {selectedStudentProgress.student.major}
                </p>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  کد ملی: {selectedStudentProgress.student.nationalCode} | ش.د: {selectedStudentProgress.student.studentNumber || '—'}
                </p>
              </div>
              <div
                className={`px-3 py-1.5 rounded-xl font-black text-xs shadow-sm ${
                  selectedStudentProgress.statusBadge === 'NEEDS_ATTENTION'
                    ? 'bg-rose-500 text-white'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {selectedStudentProgress.statusLabel}
              </div>
            </div>

            {/* Metrics 3-Col Grid */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-1">
                <div className="text-[11px] text-blue-700 font-semibold">تحقق برنامه‌های مطالعاتی</div>
                <div className="text-xl font-black text-blue-900">
                  {selectedStudentProgress.studyPlanStats.completionRate}%
                </div>
                <div className="text-[10px] text-blue-600">
                  {selectedStudentProgress.studyPlanStats.completedItems} از {selectedStudentProgress.studyPlanStats.totalItems} مبحث
                </div>
              </div>

              <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl space-y-1">
                <div className="text-[11px] text-purple-700 font-semibold">مجموع ساعت مطالعه</div>
                <div className="text-xl font-black text-purple-900">
                  {selectedStudentProgress.workReportStats.totalHours} ساعت
                </div>
                <div className="text-[10px] text-purple-600">
                  {selectedStudentProgress.workReportStats.totalReports} گزارش ثبت شده
                </div>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl space-y-1">
                <div className="text-[11px] text-amber-700 font-semibold">وضعیت تکالیف کلاسی</div>
                <div className="text-xl font-black text-amber-900">
                  {selectedStudentProgress.assignmentStats.submittedCount} / {selectedStudentProgress.assignmentStats.totalAssignments}
                </div>
                <div className="text-[10px] text-amber-600">
                  {selectedStudentProgress.assignmentStats.lateSubmissionsCount} تاخیر | {selectedStudentProgress.assignmentStats.pendingAssignmentsCount} معوق
                </div>
              </div>
            </div>

            {/* Recent Work Reports */}
            <div className="space-y-2">
              <span className="font-bold text-slate-700 block">آخرین گزارش کارهای ثبت‌شده:</span>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {selectedStudentProgress.workReportStats.recentReports.length > 0 ? (
                  selectedStudentProgress.workReportStats.recentReports.map((r: any) => (
                    <div key={r.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-[11px]">
                      <div>
                        <span className="font-bold text-slate-800">{r.activity}</span>
                        <span className="text-slate-400 mr-2 font-mono">({r.startTime} - {r.endTime})</span>
                      </div>
                      <span className="font-bold text-brand-600">{r.durationMinutes} دقیقه</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 text-[11px]">گزارش کاری ثبت نشده است</p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Edit Study Plan Modal */}
      <Modal isOpen={isEditPlanModalOpen} onClose={() => setIsEditPlanModalOpen(false)} title="ویرایش مشخصات برنامه مطالعاتی">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditPlan} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان برنامه</label>
            <input
              type="text"
              required
              value={editPlan.title}
              onChange={(e) => setEditPlan({ ...editPlan, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PersianDatePicker
              label="تاریخ شروع (شمسی)"
              required
              value={editPlan.startDate}
              onChange={(val) => setEditPlan({ ...editPlan, startDate: val })}
              placeholder="مثال: ۱۴۰۵/۰۷/۰۱"
            />
            <PersianDatePicker
              label="تاریخ پایان (شمسی)"
              required
              value={editPlan.endDate}
              onChange={(val) => setEditPlan({ ...editPlan, endDate: val })}
              placeholder="مثال: ۱۴۰۵/۰۷/۱۵"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">یادداشت و توصیه‌های مشاور</label>
            <textarea
              rows={3}
              value={editPlan.notes}
              onChange={(e) => setEditPlan({ ...editPlan, notes: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات برنامه
          </button>
        </form>
      </Modal>

      {/* Edit Plan Item Modal */}
      <Modal isOpen={isEditItemModalOpen} onClose={() => setIsEditItemModalOpen(false)} title="ویرایش فعالیت مطالعاتی">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditItem} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">عنوان فعالیت</label>
              <input
                type="text"
                required
                value={editItem.title}
                onChange={(e) => setEditItem({ ...editItem, title: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">عنوان درس</label>
              <input
                type="text"
                required
                value={editItem.subject}
                onChange={(e) => setEditItem({ ...editItem, subject: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نوع فعالیت</label>
              <select
                value={editItem.activityType}
                onChange={(e) => setEditItem({ ...editItem, activityType: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="مطالعه">مطالعه</option>
                <option value="تست‌زنی">تست‌زنی</option>
                <option value="مرور">مرور</option>
                <option value="تکلیف">تکلیف</option>
                <option value="آزمون">آزمون آزمایشی</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">روز هفته</label>
              <select
                value={editItem.dayOfWeek}
                onChange={(e) => setEditItem({ ...editItem, dayOfWeek: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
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
              <label className="block font-bold text-slate-700 mb-1">اولویت</label>
              <select
                value={editItem.priority}
                onChange={(e) => setEditItem({ ...editItem, priority: e.target.value as TaskPriority })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="LOW">پایین</option>
                <option value="MEDIUM">متوسط</option>
                <option value="HIGH">بالا</option>
                <option value="URGENT">فوری</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">ساعت برنامه‌ریزی‌شده</label>
              <input
                type="text"
                value={editItem.scheduledTime}
                onChange={(e) => setEditItem({ ...editItem, scheduledTime: e.target.value })}
                placeholder="16:30"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">مدت زمان (دقیقه)</label>
              <input
                type="number"
                min="5"
                step="5"
                required
                value={editItem.durationMinutes}
                onChange={(e) => setEditItem({ ...editItem, durationMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
              <input
                type="checkbox"
                checked={editItem.isCompleted}
                onChange={(e) => setEditItem({ ...editItem, isCompleted: e.target.checked })}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              تکمیل این فعالیت توسط دانش‌آموز ثبت شود
            </label>
          </div>

          <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات فعالیت
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        variant={confirmConfig.variant || 'destructive'}
        confirmText="بله، اطمینان دارم"
        cancelText="انصراف"
        onConfirm={() => {
          confirmConfig.onConfirm();
          setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />

      <Student360Drawer
        isOpen={isStudent360Open}
        onClose={() => setIsStudent360Open(false)}
        studentId={student360Id}
      />

      <CounselorPlanningDrawer
        isOpen={isPlanningDrawerOpen}
        onClose={() => setIsPlanningDrawerOpen(false)}
        studentId={planningStudentId}
        onPlanUpdated={fetchData}
      />

      <ChatConsultationModal
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
      />
    </div>
  );
}
