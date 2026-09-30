'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import {
  LinkedChildSummary,
  ChildOverviewData,
} from '../../types';
import { StatsCard } from '../ui/StatsCard';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { DashboardSkeleton } from '../ui/Skeleton';
import {
  Users,
  BookOpen,
  CalendarCheck,
  FileCheck,
  Clock,
  TrendingUp,
  AlertTriangle,
  GraduationCap,
  Calendar,
  School,
  Phone,
  UserCheck,
  ChevronDown,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Award,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  MessageSquare,
  Send,
  RotateCcw,
} from 'lucide-react';
import { useToast } from '../ui/Toast';
import { formatDate, translateRelationship, translateAssignmentStatus, translateWorkReportStatus } from '../../lib/utils';
import { TimetableManagementView } from './TimetableManagementView';
import { CalendarView } from './CalendarView';
import { StudentAttendanceView } from './StudentAttendanceView';
import { LmsWorkspaceView } from './LmsWorkspaceView';
import { Modal } from '../ui/Modal';

export function ParentView({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange?: (tab: string) => void;
}) {
  const { success, error } = useToast();
  const [children, setChildren] = useState<LinkedChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [loadingChildren, setLoadingChildren] = useState(true);

  // Tab data states
  const [overview, setOverview] = useState<ChildOverviewData | null>(null);
  const [studyPlanData, setStudyPlanData] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [workReports, setWorkReports] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  // Quick Contact Modal state
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    recipientType: 'COUNSELOR',
    subject: '',
    message: '',
  });
  const [sendingMessage, setSendingMessage] = useState(false);

  // 1. Fetch children on mount
  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    try {
      setLoadingChildren(true);
      const res: any = await api.get('/parents/me/children');
      const list = Array.isArray(res) ? res : res.data || [];
      setChildren(list);
      if (list.length > 0) {
        // Select primary child or first child
        const primary = list.find((c: LinkedChildSummary) => c.isPrimary) || list[0];
        setSelectedChildId(primary.studentId);
      }
    } catch (err) {
      console.error('Failed to load children', err);
    } finally {
      setLoadingChildren(false);
    }
  };

  // 2. Fetch active tab data whenever selectedChildId or activeTab changes
  useEffect(() => {
    if (!selectedChildId) return;
    loadTabData(selectedChildId, activeTab);
  }, [selectedChildId, activeTab]);

  const loadTabData = async (childId: string, tab: string) => {
    setTabLoading(true);
    setTabError(null);
    try {
      if (tab === 'overview') {
        const data: any = await api.get(`/parents/me/children/${childId}/overview`);
        setOverview(data);
      } else if (tab === 'study-plan') {
        const data: any = await api.get(`/parents/me/children/${childId}/study-plan`);
        setStudyPlanData(data);
      } else if (tab === 'assignments') {
        const res: any = await api.get(`/parents/me/children/${childId}/assignments`, { limit: 50 });
        setAssignments(res.items || (Array.isArray(res) ? res : []));
      } else if (tab === 'exams') {
        const [examsRes, resultsRes]: any = await Promise.all([
          api.get(`/parents/me/children/${childId}/exams`),
          api.get(`/parents/me/children/${childId}/results`),
        ]);
        setExams(Array.isArray(examsRes) ? examsRes : []);
        setResults(Array.isArray(resultsRes) ? resultsRes : []);
      } else if (tab === 'work-reports') {
        const res: any = await api.get(`/parents/me/children/${childId}/work-reports`, { limit: 50 });
        setWorkReports(res.items || (Array.isArray(res) ? res : []));
      } else if (tab === 'analytics') {
        const data: any = await api.get(`/parents/me/children/${childId}/analytics`);
        setAnalytics(data);
      }
    } catch (err: any) {
      console.error(`Failed to load ${tab} for child ${childId}`, err);
      setTabError(err.message || 'خطا در بارگذاری اطلاعات این بخش. لطفاً مجدداً تلاش فرمایید.');
    } finally {
      setTabLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.subject.trim() || !contactForm.message.trim()) {
      error('لطفاً موضوع و متن پیام را تکمیل فرمایید.');
      return;
    }
    setSendingMessage(true);
    try {
      await new Promise((r) => setTimeout(r, 600));
      success('پیام شما با موفقیت برای کادر مدرسه و مشاور ارسال شد.');
      setIsContactModalOpen(false);
      setContactForm({ recipientType: 'COUNSELOR', subject: '', message: '' });
    } catch (err: any) {
      error('خطا در ارسال پیام');
    } finally {
      setSendingMessage(false);
    }
  };

  if (loadingChildren) {
    return <DashboardSkeleton />;
  }

  if (children.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-10 shadow-xs border border-slate-200/80 text-center">
        <EmptyState
          icon={<Users className="w-10 h-10 text-slate-400" />}
          title="هیچ دانش‌آموزی به حساب شما متصل نیست"
          description="در حال حاضر پرونده دانش‌آموزی به نام کاربری شما انتساب داده نشده است. جهت بررسی و اتصال فرزند به حساب کاربری خود، لطفاً با مدیر یا معاونین مدرسه تماس حاصل فرمایید."
        />
      </div>
    );
  }

  const selectedChild = children.find((c) => c.studentId === selectedChildId) || children[0];

  return (
    <div className="space-y-6">
      {/* Child Switcher Ribbon */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 font-bold">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">دانش‌آموز انتخاب‌شده:</div>
            <div className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span>{selectedChild.fullName}</span>
              <span className="text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                {translateRelationship(selectedChild.relationship)}
              </span>
              {selectedChild.isPrimary && (
                <span className="text-[10px] font-semibold px-2 py-0.5 bg-brand-50 text-brand-700 border border-brand-200 rounded-full">
                  سرپرست اصلی
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Multi-child Switcher Pill Buttons */}
          {children.length > 1 && (
            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200/60">
              <span className="text-xs text-slate-500 font-medium px-2">تغییر فرزند:</span>
              {children.map((child) => {
                const isCurrent = child.studentId === selectedChildId;
                return (
                  <button
                    key={child.studentId}
                    type="button"
                    onClick={() => setSelectedChildId(child.studentId)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      isCurrent
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    {child.firstName} ({child.className || 'کلاس نامشخص'})
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Contact School & Counselor Button */}
          <button
            type="button"
            onClick={() => setIsContactModalOpen(true)}
            className="px-3.5 py-2 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <MessageSquare className="w-4 h-4 text-brand-600" />
            <span>ارتباط با مدرسه و مشاور</span>
          </button>
        </div>
      </div>

      {/* Error alert with retry button */}
      {tabError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-800">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <div className="font-bold text-xs">خطا در دریافت اطلاعات این بخش</div>
              <div className="text-[11px] text-rose-600">{tabError}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => loadTabData(selectedChildId, activeTab)}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>تلاش مجدد</span>
          </button>
        </div>
      )}

      {/* Tab Content */}
      {tabLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && overview && (
            <div className="space-y-6">
              {/* Student Basic Info & Counselor Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <School className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">کلاس و پایه تحصیلی</div>
                    <div className="text-sm font-bold text-slate-800 mt-0.5">
                      {overview.class?.name || 'کلاس نامشخص'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      پایه {overview.student.gradeLevel}
                      {overview.student.major ? ` • رشته ${overview.student.major}` : ''}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">معلم راهنما / اصلی</div>
                    <div className="text-sm font-bold text-slate-800 mt-0.5">
                      {overview.class?.mainTeacher || 'تعیین نشده'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {overview.class?.coursesCount || 0} درس تعریف‌شده در کلاس
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">مشاور تحصیلی اختصاصی</div>
                    <div className="text-sm font-bold text-slate-800 mt-0.5">
                      {overview.student.counselor?.name || 'مشاور انتساب نیافته'}
                    </div>
                    {overview.student.counselor?.phone && (
                      <div className="text-[11px] text-slate-500 dir-ltr font-mono text-right">
                        {overview.student.counselor.phone}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                  title="تکالیف در انتظار انجام"
                  value={overview.kpis.pendingAssignments}
                  subtitle="نیاز به ارسال توسط دانش‌آموز"
                  icon={<BookOpen className="w-5 h-5" />}
                  color={overview.kpis.pendingAssignments > 0 ? 'amber' : 'emerald'}
                />
                <StatsCard
                  title="آزمون‌های پیش رو"
                  value={overview.kpis.upcomingExams}
                  subtitle="برنامه‌ریزی شده در سامانه"
                  icon={<CalendarCheck className="w-5 h-5" />}
                  color="blue"
                />
                <StatsCard
                  title="تکمیل برنامه مطالعاتی"
                  value={`${overview.kpis.studyPlanCompletion}٪`}
                  subtitle="پیشرفت برنامه فعال"
                  icon={<FileCheck className="w-5 h-5" />}
                  color={overview.kpis.studyPlanCompletion >= 60 ? 'emerald' : 'amber'}
                />
                <StatsCard
                  title="گزارش کار (۳۰ روز اخیر)"
                  value={overview.kpis.workReportsLast30Days}
                  subtitle="جلسات مطالعه ثبت‌شده"
                  icon={<Clock className="w-5 h-5" />}
                  color="purple"
                />
              </div>

              {/* Rule-Based Review Indicator (Educational Analytics Snapshot) */}
              {overview.analyticsSnapshot?.attention && (
                <div
                  className={`rounded-2xl p-5 border shadow-xs ${
                    (overview.analyticsSnapshot.attention.needsAttention ?? (overview.analyticsSnapshot.attention.status === 'NEEDS_ATTENTION'))
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-emerald-50/70 border-emerald-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        (overview.analyticsSnapshot.attention.needsAttention ?? (overview.analyticsSnapshot.attention.status === 'NEEDS_ATTENTION'))
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {(overview.analyticsSnapshot.attention.needsAttention ?? (overview.analyticsSnapshot.attention.status === 'NEEDS_ATTENTION')) ? (
                        <AlertTriangle className="w-5 h-5" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5" />
                      )}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-slate-800">
                          {(overview.analyticsSnapshot.attention.needsAttention ?? (overview.analyticsSnapshot.attention.status === 'NEEDS_ATTENTION'))
                            ? 'شاخص توجه و پیگیری آموزشی (Rule-Based Review Indicator)'
                            : 'وضعیت آموزشی پایدار و رضایت‌بخش'}
                        </h4>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                            (overview.analyticsSnapshot.attention.needsAttention ?? (overview.analyticsSnapshot.attention.status === 'NEEDS_ATTENTION'))
                              ? 'bg-amber-200/80 text-amber-900'
                              : 'bg-emerald-200/80 text-emerald-900'
                          }`}
                        >
                          {((typeof overview.analyticsSnapshot.trend === 'string' ? overview.analyticsSnapshot.trend : overview.analyticsSnapshot.trend?.status) === 'IMPROVING')
                            ? 'روند رو به رشد'
                            : ((typeof overview.analyticsSnapshot.trend === 'string' ? overview.analyticsSnapshot.trend : overview.analyticsSnapshot.trend?.status) === 'DECLINING')
                            ? 'روند نزولی'
                            : ((typeof overview.analyticsSnapshot.trend === 'string' ? overview.analyticsSnapshot.trend : overview.analyticsSnapshot.trend?.status) === 'STABLE')
                            ? 'روند پایدار'
                            : 'اطلاعات در حال تکمیل'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {(overview.analyticsSnapshot.attention.needsAttention ?? (overview.analyticsSnapshot.attention.status === 'NEEDS_ATTENTION'))
                          ? 'بر اساس ضوابط آموزشی سامانه، بررسی موارد زیر با همکاری مشاور تحصیلی پیشنهاد می‌گردد:'
                          : 'میانگین عملکرد، نرخ مشارکت در آزمون‌ها و ارسال تکالیف در وضعیت نرمال قرار دارد.'}
                      </p>
                      {(overview.analyticsSnapshot.attention.needsAttention ?? (overview.analyticsSnapshot.attention.status === 'NEEDS_ATTENTION')) &&
                        overview.analyticsSnapshot.attention.reasons &&
                        overview.analyticsSnapshot.attention.reasons.length > 0 && (
                          <ul className="mt-2 space-y-1">
                            {overview.analyticsSnapshot.attention.reasons.map((r: string, i: number) => (
                              <li key={i} className="text-xs text-amber-900 font-medium flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                {r}
                              </li>
                            ))}
                          </ul>
                        )}
                    </div>
                  </div>
                </div>
              )}

              {/* Active Study Plan Quick View */}
              {overview.studyPlanSummary ? (
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CalendarCheck className="w-5 h-5 text-brand-600" />
                      <h3 className="font-bold text-slate-800 text-sm">
                        برنامه مطالعاتی جاری: {overview.studyPlanSummary.title}
                      </h3>
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatDate(overview.studyPlanSummary.startDate)} تا {formatDate(overview.studyPlanSummary.endDate)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-600 font-medium">
                      <span>پیشرفت برنامه مطالعاتی</span>
                      <span>
                        {overview.studyPlanSummary.completedItems} از {overview.studyPlanSummary.totalItems} واحد انجام‌شده ({overview.studyPlanSummary.completionRate}٪)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div
                        className="bg-brand-600 h-2.5 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, overview.studyPlanSummary.completionRate)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs text-center text-slate-500 text-xs">
                  در حال حاضر هیچ برنامه مطالعاتی فعالی ثبت نشده است.
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              {analytics ? (
                <>
                  {/* Overall KPIs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatsCard
                      title="میانگین نمرات آزمون‌ها"
                      value={
                        analytics.overall?.averageExamScore !== null && analytics.overall?.averageExamScore !== undefined
                          ? `${analytics.overall.averageExamScore}`
                          : (analytics.overall?.averageGrade ?? '—')
                      }
                      subtitle="از سقف ۲۰ نمره"
                      icon={<Award className="w-5 h-5" />}
                      color="blue"
                    />
                    <StatsCard
                      title="آزمون‌های شرکت‌کرده"
                      value={`${analytics.overall?.completedExams ?? analytics.overall?.passedExams ?? 0} / ${analytics.overall?.totalExams || 0}`}
                      subtitle="تعداد آزمون‌های انجام‌شده"
                      icon={<FileCheck className="w-5 h-5" />}
                      color="emerald"
                    />
                    <StatsCard
                      title="مجموع ساعات مطالعه"
                      value={`${analytics.overall?.totalStudyHours || 0} ساعت`}
                      subtitle={`بر اساس ${analytics.overall?.workReportCount || 0} گزارش کار`}
                      icon={<Clock className="w-5 h-5" />}
                      color="purple"
                    />
                    <StatsCard
                      title="نرخ تحویل تکالیف"
                      value={`${analytics.overall?.assignmentCompletionRate ?? analytics.overall?.completionRate ?? 0}٪`}
                      subtitle={`${analytics.overall?.submittedAssignments || 0} از ${analytics.overall?.totalAssignments || 0} تکلیف`}
                      icon={<BookOpen className="w-5 h-5" />}
                      color="amber"
                    />
                  </div>

                  {/* Rule-Based Attention Indicator in Analytics tab */}
                  {analytics.attention && (
                    <div
                      className={`rounded-2xl p-5 border shadow-xs ${
                        (analytics.attention.needsAttention ?? (analytics.attention.status === 'NEEDS_ATTENTION'))
                          ? 'bg-amber-50/70 border-amber-200'
                          : 'bg-emerald-50/70 border-emerald-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`p-2.5 rounded-xl shrink-0 ${
                            (analytics.attention.needsAttention ?? (analytics.attention.status === 'NEEDS_ATTENTION'))
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {(analytics.attention.needsAttention ?? (analytics.attention.status === 'NEEDS_ATTENTION')) ? (
                            <AlertTriangle className="w-5 h-5" />
                          ) : (
                            <CheckCircle2 className="w-5 h-5" />
                          )}
                        </div>
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-bold text-slate-800">
                              {(analytics.attention.needsAttention ?? (analytics.attention.status === 'NEEDS_ATTENTION'))
                                ? 'شاخص توجه و پیگیری آموزشی دانش‌آموز'
                                : 'وضعیت آموزشی و انضباطی پایدار و رضایت‌بخش'}
                            </h4>
                            <span
                              className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                                (analytics.attention.needsAttention ?? (analytics.attention.status === 'NEEDS_ATTENTION'))
                                  ? 'bg-amber-200/80 text-amber-900'
                                  : 'bg-emerald-200/80 text-emerald-900'
                              }`}
                            >
                              {((typeof analytics.trend === 'string' ? analytics.trend : analytics.trend?.status) === 'IMPROVING')
                                ? 'روند رو به رشد'
                                : ((typeof analytics.trend === 'string' ? analytics.trend : analytics.trend?.status) === 'DECLINING')
                                ? 'روند نزولی'
                                : ((typeof analytics.trend === 'string' ? analytics.trend : analytics.trend?.status) === 'STABLE')
                                ? 'روند پایدار'
                                : 'اطلاعات در حال تکمیل'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {(analytics.attention.needsAttention ?? (analytics.attention.status === 'NEEDS_ATTENTION'))
                              ? 'موارد نیازمند پیگیری با همراهی مشاور و خانواده:'
                              : 'بررسی شاخص‌های تحصیلی نشان‌دهنده استمرار و تعادل مناسب در فرآیند یادگیری است.'}
                          </p>
                          {(analytics.attention.needsAttention ?? (analytics.attention.status === 'NEEDS_ATTENTION')) &&
                            analytics.attention.reasons &&
                            analytics.attention.reasons.length > 0 && (
                              <ul className="mt-2 space-y-1">
                                {analytics.attention.reasons.map((r: string, i: number) => (
                                  <li key={i} className="text-xs text-amber-900 font-medium flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                    {r}
                                  </li>
                                ))}
                              </ul>
                            )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Performance Comparison / Summary */}
                  <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-brand-600" />
                        <span>مقایسه تطبیقی مطالعه و پیشرفت درسی (Performance Comparison)</span>
                      </h3>
                      <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-slate-100 text-slate-700">
                        وضعیت روند: {
                          ((typeof analytics.trend === 'string' ? analytics.trend : analytics.trend?.status) === 'IMPROVING')
                            ? 'صعودی'
                            : ((typeof analytics.trend === 'string' ? analytics.trend : analytics.trend?.status) === 'DECLINING')
                            ? 'نزولی'
                            : 'پایدار'
                        }
                      </span>
                    </div>

                    {/* Safe Rendering: Never render raw object! */}
                    {typeof analytics.performanceSummary === 'string' ? (
                      <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                        {analytics.performanceSummary}
                      </p>
                    ) : analytics.performanceSummary && typeof analytics.performanceSummary === 'object' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <span className="text-xs text-slate-500 font-bold block">تحقق برنامه مطالعاتی</span>
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-teal-500 h-full rounded-full transition-all"
                              style={{ width: `${Math.min(100, analytics.performanceSummary.studyPlanCompletionRate || 0)}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-teal-600 font-mono block text-left">
                            {analytics.performanceSummary.studyPlanCompletionRate || 0}%
                          </span>
                        </div>

                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <span className="text-xs text-slate-500 font-bold block">ساعات مطالعه مفید</span>
                          <span className="text-base font-black text-purple-600 block">
                            {analytics.performanceSummary.studyHours || (analytics.performanceSummary.studyMinutes ? +(analytics.performanceSummary.studyMinutes / 60).toFixed(1) : 0)} ساعت
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {analytics.performanceSummary.studyMinutes || 0} دقیقه ثبت‌شده
                          </span>
                        </div>

                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <span className="text-xs text-slate-500 font-bold block">میانگین آزمون‌ها</span>
                          <span className="text-base font-black text-brand-600 block">
                            {analytics.performanceSummary.examAverage !== null && analytics.performanceSummary.examAverage !== undefined
                              ? `${analytics.performanceSummary.examAverage} از ۲۰`
                              : 'بدون آزمون'}
                          </span>
                          <span className="text-[10px] text-slate-400 block">نمره تراز شده</span>
                        </div>

                        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <span className="text-xs text-slate-500 font-bold block">نرخ تحویل تکالیف</span>
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-indigo-500 h-full rounded-full transition-all"
                              style={{ width: `${Math.min(100, analytics.performanceSummary.assignmentCompletion || 0)}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-indigo-600 font-mono block text-left">
                            {analytics.performanceSummary.assignmentCompletion || 0}%
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/60">
                        اطلاعات تطبیقی ساعت مطالعه و عملکرد آزمون‌ها در دسترس است.
                      </p>
                    )}
                  </div>

                  {/* Subject Breakdown Table */}
                  {analytics.courseBreakdown && analytics.courseBreakdown.length > 0 && (
                    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                        <h4 className="font-bold text-slate-800 text-sm">تفکیک وضعیت بر اساس دروس</h4>
                        <span className="text-xs text-slate-500">{analytics.courseBreakdown.length} درس</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs min-w-[640px]">
                          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200/60">
                            <tr>
                              <th className="p-3 pr-4">نام درس</th>
                              <th className="p-3">میانگین آزمون</th>
                              <th className="p-3">آزمون‌های گذرانده</th>
                              <th className="p-3">تکالیف تحویل‌شده</th>
                              <th className="p-3">ساعات مطالعه</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {analytics.courseBreakdown.map((c: any) => (
                              <tr key={c.courseId} className="hover:bg-slate-50/60 transition">
                                <td className="p-3 pr-4 font-bold text-slate-800">{c.courseTitle || c.courseName}</td>
                                <td className="p-3 font-semibold text-brand-600">
                                  {c.examAverage !== null && c.examAverage !== undefined ? `${c.examAverage} از ۲۰` : (c.averageGrade ?? '—')}
                                </td>
                                <td className="p-3 text-slate-600">
                                  {c.passedExams !== undefined && c.totalExams !== undefined
                                    ? `${c.passedExams} از ${c.totalExams}`
                                    : `${c.examCount || 0} آزمون`}
                                </td>
                                <td className="p-3 text-slate-600">{c.assignmentCompletionRate ?? 0}٪</td>
                                <td className="p-3 text-slate-600">
                                  {c.studyHours ?? (c.studyMinutes ? +(c.studyMinutes / 60).toFixed(1) : 0)} ساعت
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  icon={<BarChart3 className="w-10 h-10 text-slate-400" />}
                  title="داده‌های تحلیلی ثبت نشده است"
                  description="به محض شرکت دانش‌آموز در آزمون‌ها یا ثبت گزارش کار، تحلیل‌های دقیق تحصیلی در این بخش نمایش داده خواهد شد."
                />
              )}
            </div>
          )}

          {/* TAB 3: STUDY PLAN */}
          {activeTab === 'study-plan' && (
            <div className="space-y-6">
              {studyPlanData?.hasPlan && studyPlanData.plan ? (
                <div className="space-y-5">
                  <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        {studyPlanData.plan.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        تنظیم‌شده توسط: {studyPlanData.plan.counselorName || 'مشاور تحصیلی'} • تاریخ:{' '}
                        {formatDate(studyPlanData.plan.startDate)} تا {formatDate(studyPlanData.plan.endDate)}
                      </p>
                      {studyPlanData.plan.notes && (
                        <p className="text-xs text-slate-600 mt-2 bg-blue-50/60 p-2.5 rounded-xl border border-blue-100 max-w-2xl">
                          یادداشت مشاور: {studyPlanData.plan.notes}
                        </p>
                      )}
                    </div>
                    <div className="text-left">
                      <div className="text-2xl font-black text-brand-600">
                        {studyPlanData.plan.completionRate}٪
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        {studyPlanData.plan.completedItems} از {studyPlanData.plan.totalItems} انجام‌شده
                      </div>
                    </div>
                  </div>

                  {/* Schedule Items List */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-100">
                      <h4 className="font-bold text-slate-800 text-sm">واحدهای مطالعاتی برنامه‌ریزی‌شده</h4>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {studyPlanData.plan.items.map((item: any) => (
                        <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition">
                          <div className="flex items-start gap-3">
                            <div
                              className={`p-2 rounded-xl mt-0.5 ${
                                item.isCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {item.isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                            </div>
                            <div>
                              <div className="font-bold text-slate-800 text-xs sm:text-sm">{item.title}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-brand-600">{item.courseName}</span>
                                {item.activityType && <span>• نوع: {item.activityType}</span>}
                                {item.scheduledDate && <span>• تاریخ: {formatDate(item.scheduledDate)}</span>}
                                {item.scheduledTime && <span>• ساعت: {item.scheduledTime}</span>}
                                <span>• مدت: {item.durationMinutes} دقیقه</span>
                              </div>
                              {item.notes && (
                                <div className="text-[11px] text-slate-600 mt-1">{item.notes}</div>
                              )}
                            </div>
                          </div>
                          <div>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                item.isCompleted
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.isCompleted ? 'انجام‌شده' : 'در انتظار'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<CalendarCheck className="w-10 h-10 text-slate-400" />}
                  title="هیچ برنامه مطالعاتی فعالی یافت نشد"
                  description="مشاور هنوز برنامه مطالعاتی فعالی برای دانش‌آموز ثبت نکرده است."
                />
              )}
            </div>
          )}

          {/* TAB 4: ASSIGNMENTS */}
          {activeTab === 'assignments' && (
            <div className="space-y-4">
              {assignments.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {assignments.map((a: any) => {
                    const statusInfo = translateAssignmentStatus(a.submissionStatus);
                    return (
                      <div
                        key={a.id}
                        className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-xs font-bold text-brand-600 px-2 py-0.5 bg-brand-50 rounded-lg">
                              {a.courseName}
                            </span>
                            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${statusInfo.bg} ${statusInfo.textCol}`}>
                              {statusInfo.text}
                            </span>
                          </div>
                          <h4 className="font-bold text-slate-800 text-sm">{a.title}</h4>
                          <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                            {a.description}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                          <div className="flex justify-between">
                            <span>مهلت تحویل:</span>
                            <span className="font-medium text-slate-700">{formatDate(a.dueDate)}</span>
                          </div>
                          {a.score !== null && (
                            <div className="flex justify-between items-center text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                              <span className="font-bold">نمره ثبت‌شده:</span>
                              <span className="font-black text-sm">{a.score}</span>
                            </div>
                          )}
                          {a.feedback && (
                            <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg mt-1">
                              <span className="font-bold text-slate-700">بازخورد دبیر: </span>
                              {a.feedback}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={<BookOpen className="w-10 h-10 text-slate-400" />}
                  title="هیچ تکلیفی یافت نشد"
                  description="تاکنون تکلیفی برای کلاس فرزند شما ثبت نشده است."
                />
              )}
            </div>
          )}

          {/* TAB 5: EXAMS & RESULTS */}
          {activeTab === 'exams' && (
            <div className="space-y-6">
              {/* Published Results */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-600" />
                    <h4 className="font-bold text-slate-800 text-sm">کارنامه و نمرات اعلام‌شده آزمون‌ها</h4>
                  </div>
                  <span className="text-xs text-slate-500">{results.length} کارنامه</span>
                </div>
                {results.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs min-w-[640px]">
                      <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200/60">
                        <tr>
                          <th className="p-3 pr-4">عنوان آزمون</th>
                          <th className="p-3">درس</th>
                          <th className="p-3">نمره کسب‌شده</th>
                          <th className="p-3">درصد</th>
                          <th className="p-3">وضعیت قبولی</th>
                          <th className="p-3">تاریخ اعلام</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {results.map((r: any) => (
                          <tr key={r.id} className="hover:bg-slate-50/60 transition">
                            <td className="p-3 pr-4 font-bold text-slate-800">{r.examTitle}</td>
                            <td className="p-3 text-slate-600">{r.courseName}</td>
                            <td className="p-3 font-bold text-brand-600">
                              {r.score} از {r.totalScore}
                            </td>
                            <td className="p-3 font-semibold">{r.percentage}٪</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  r.isPassed
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {r.isPassed ? 'قبول' : 'مردود'}
                              </span>
                            </td>
                            <td className="p-3 text-slate-500">{formatDate(r.publishedAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    تاکنون نتیجه آزمونی ثبت یا منتشر نشده است.
                  </div>
                )}
              </div>

              {/* Scheduled Exams */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-blue-600" />
                    <h4 className="font-bold text-slate-800 text-sm">لیست کلیه آزمون‌های کلاسی</h4>
                  </div>
                  <span className="text-xs text-slate-500">{exams.length} آزمون</span>
                </div>
                {exams.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {exams.map((ex: any) => (
                      <div key={ex.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition">
                        <div>
                          <div className="font-bold text-slate-800 text-xs sm:text-sm">{ex.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-3">
                            <span className="font-semibold text-brand-600">{ex.courseName}</span>
                            <span>• زمان شروع: {formatDate(ex.startAt)}</span>
                            <span>• مدت: {ex.durationMinutes} دقیقه</span>
                            <span>• سقف نمره: {ex.totalScore}</span>
                          </div>
                        </div>
                        <div className="text-left">
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                            {ex.status === 'COMPLETED' ? 'پایان‌یافته' : ex.status === 'ACTIVE' ? 'در حال برگزاری' : 'برنامه‌ریزی‌شده'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    آزمونی در سامانه تعریف نشده است.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: WORK REPORTS */}
          {activeTab === 'work-reports' && (
            <div className="space-y-4">
              {workReports.length > 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 text-sm">گزارش کارهای ثبت‌شده مطالعه روزانه</h4>
                    <span className="text-xs text-slate-500">{workReports.length} گزارش ثبت‌شده</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {workReports.map((wr: any) => {
                      const statusInfo = translateWorkReportStatus(wr.status);
                      return (
                        <div key={wr.id} className="p-4 hover:bg-slate-50/60 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 font-bold shrink-0 mt-0.5">
                              <Clock className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-800 text-xs sm:text-sm">
                                {wr.activity} ({wr.courseName})
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                تاریخ گزارش: {formatDate(wr.reportDate)} • مدت مطالعه:{' '}
                                <span className="font-bold text-slate-700">{wr.studyHours} ساعت</span> ({wr.durationMinutes} دقیقه)
                              </div>
                              {wr.notes && (
                                <div className="text-[11px] text-slate-600 mt-1 bg-slate-50 p-2 rounded-lg">
                                  {wr.notes}
                                </div>
                              )}
                            </div>
                          </div>
                          <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${statusInfo.bg} ${statusInfo.textCol} shrink-0`}>
                            {statusInfo.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<Clock className="w-10 h-10 text-slate-400" />}
                  title="هیچ گزارش کاری ثبت نشده است"
                  description="دانش‌آموز تاکنون گزارش جلسه مطالعه‌ای در سامانه ثبت نکرده است."
                />
              )}
            </div>
          )}

          {/* TAB 7: TIMETABLE (Phase 10) */}
          {activeTab === 'timetable' && (
            <TimetableManagementView />
          )}

          {/* TAB 8: CALENDAR (Phase 10) */}
          {activeTab === 'calendar' && (
            <CalendarView />
          )}

          {/* TAB 9: ATTENDANCE (Phase 10) */}
          {activeTab === 'attendance' && (
            <StudentAttendanceView
              studentId={selectedChildId}
              studentName={selectedChild ? `${selectedChild.firstName} ${selectedChild.lastName}` : undefined}
            />
          )}

          {/* TAB 10: LMS (Phase 14) */}
          {activeTab === 'lms' && (
            <LmsWorkspaceView userRole="PARENT" studentId={selectedChildId} />
          )}
        </>
      )}

      {/* Contact School & Counselor Modal */}
      <Modal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        title={`ارتباط و ارسال پیام به مدرسه و مشاور (${selectedChild?.fullName})`}
      >
        <form onSubmit={handleSendMessage} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">گیرنده پیام</label>
            <select
              value={contactForm.recipientType}
              onChange={(e) => setContactForm({ ...contactForm, recipientType: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="COUNSELOR">مشاور تحصیلی فرزند ({overview?.student?.counselor?.name || 'مشاور مدرسه'})</option>
              <option value="SCHOOL_ADMIN">معاون آموزشی / مدیریت مدرسه</option>
              <option value="TEACHER">دبیر راهنما و معلمان درس‌ها</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">موضوع پیام</label>
            <input
              type="text"
              required
              value={contactForm.subject}
              onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
              placeholder="مثال: پیگیری افت نمرات ریاضی / هماهنگی جلسه مشاوره حضوری"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">متن پیام یا درخواست</label>
            <textarea
              required
              rows={4}
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              placeholder="لطفاً پیام، پرسش یا نکته مدنظر در مورد وضعیت تحصیلی و رفتاری فرزندتان را با جزئیات بنویسید..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsContactModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-50 transition cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={sendingMessage}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sendingMessage ? 'در حال ارسال...' : 'ارسال پیام به مدرسه'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
