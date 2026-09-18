'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { StatsCard } from '../ui/StatsCard';
import { DashboardSkeleton } from '../ui/Skeleton';
import { useToast } from '../ui/Toast';
import {
  TrendingUp,
  BarChart3,
  Layers,
  BookOpen,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Users,
  Award,
  Filter,
  RotateCw,
  GraduationCap,
  Briefcase,
  HeartHandshake,
  ShieldCheck,
  Eye,
  CalendarCheck,
} from 'lucide-react';

interface SchoolManagementProps {
  userRole?: string;
  initialSchoolId?: string;
  onOpenStudent360?: (studentProfileId: string) => void;
}

export function SchoolManagementAnalyticsView({
  userRole = 'SCHOOL_ADMIN',
  initialSchoolId,
  onOpenStudent360,
}: SchoolManagementProps) {
  const [data, setData] = useState<any>(null);
  const [classesList, setClassesList] = useState<any[]>([]);
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [classesAnalytics, setClassesAnalytics] = useState<any[]>([]);
  const [coursesAnalytics, setCoursesAnalytics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();

  // Filters
  const [timeRange, setTimeRange] = useState<string>('all_time');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('ALL');

  const fetchManagementData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params: any = {};
      if (timeRange && timeRange !== 'all_time') params.timeRange = timeRange;
      if (selectedClassId && selectedClassId !== 'ALL') params.classId = selectedClassId;
      if (selectedCourseId && selectedCourseId !== 'ALL') params.courseId = selectedCourseId;
      if (initialSchoolId && initialSchoolId !== 'ALL') params.schoolId = initialSchoolId;

      const [mgmtRes, classesRes, coursesRes, classAnalyticsRes, courseAnalyticsRes] = await Promise.all([
        api.get<any>('/dashboard/management/school', { params }),
        api.get<any[]>('/classes').catch(() => []),
        api.get<any[]>('/classes/courses').catch(() => []),
        api.get<any>('/analytics/classes').catch(() => null),
        api.get<any>('/analytics/courses').catch(() => null),
      ]);

      setData(mgmtRes);
      setClassesList(classesRes || []);
      setCoursesList(coursesRes || []);
      setClassesAnalytics(classAnalyticsRes?.items || []);
      setCoursesAnalytics(courseAnalyticsRes?.items || []);

      if (isManualRefresh) {
        toast.success('داده‌های میز هوشمندی با موفقیت به‌روزرسانی شد');
      }
    } catch (err: any) {
      console.error('Error fetching school management data', err);
      toast.error(err?.message || 'خطا در بارگذاری داده‌های مدیریتی مدرسه');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchManagementData();
  }, [timeRange, selectedClassId, selectedCourseId, initialSchoolId]);

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  const kpis = data?.kpis || {};
  const school = data?.school || {};
  const capacity = school?.capacity || {};
  const attention = data?.attention || {};
  const charts = data?.charts || {};

  // Capacity calculations with zero-division safety
  const maxStudents = capacity.maxStudents || 500;
  const currentStudents = kpis.users?.totalStudents || 0;
  const studentCapacityPct = Math.min(100, Math.round((currentStudents / maxStudents) * 100));

  const maxTeachers = capacity.maxTeachers || 50;
  const currentTeachers = kpis.users?.totalTeachers || 0;
  const teacherCapacityPct = Math.min(100, Math.round((currentTeachers / maxTeachers) * 100));

  const maxCounselors = capacity.maxCounselors || 10;
  const currentCounselors = kpis.users?.totalCounselors || 0;
  const counselorCapacityPct = Math.min(100, Math.round((currentCounselors / maxCounselors) * 100));

  // Assignment distribution calculations
  const assignDist = charts.assignmentStatusDistribution || {};
  const totalAssignItems = Object.values(assignDist).reduce((a: number, b: any) => a + (Number(b) || 0), 0) as number;

  // Study plan items distribution
  const planDist = charts.studyPlanItemsDistribution || {};
  const totalPlanItems = Object.values(planDist).reduce((a: number, b: any) => a + (Number(b) || 0), 0) as number;

  return (
    <div className="space-y-6">
      {/* Hero Banner with Multi-Tenant Identity */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-700/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
            <TrendingUp className="w-6 h-6 text-indigo-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold">میز ارزیابی و هوشمندی مدیریتی مدرسه</h3>
              <span className="px-2 py-0.5 bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded-full text-[10px] font-mono">
                Phase 9.5 Intelligence
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              مدرسه: <span className="text-white font-bold">{school.name || 'مدرسه جاری'}</span> (کد شناسه: <span className="font-mono text-indigo-300">{school.code || '—'}</span>)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 bg-white/10 border border-white/15 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-2">
            <span>دانش‌آموزان فعال:</span>
            <span className="font-mono text-white text-sm font-black">{currentStudents} نفر</span>
          </div>
          <div className="px-3.5 py-2 bg-rose-500/20 border border-rose-400/40 rounded-xl text-xs font-bold text-rose-300 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>{attention.needsAttentionCount || 0} نیازمند بازبینی آموزشی</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <Filter className="w-4 h-4 text-brand-600" />
            <span>فیلترهای مدیریتی:</span>
          </div>

          {/* Time Range Filter */}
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

          {/* Class Filter */}
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="ALL">همه کلاس‌ها</option>
            {classesList.map((c) => (
              <option key={c.id} value={c.id}>
                کلاس {c.name} ({c.gradeLevel})
              </option>
            ))}
          </select>

          {/* Course Filter */}
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="ALL">همه دروس</option>
            {coursesList.map((crs) => (
              <option key={crs.id} value={crs.id}>
                {crs.name} ({crs.code || 'بدون کد'})
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => fetchManagementData(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition disabled:opacity-50"
        >
          <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>به‌روزرسانی شاخص‌ها</span>
        </button>
      </div>

      {/* Capacity & Quota Utilization Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <h4 className="text-sm font-bold text-slate-800">میزان مصرف ظرفیت و سقف‌های مجاز مدرسه</h4>
          </div>
          <span className="text-[11px] text-slate-400">کنترل لایسنس و دسترسی چندمستاجره</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Students Capacity */}
          <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-emerald-600" />
                ظرفیت دانش‌آموزان:
              </span>
              <span className="font-mono font-bold text-slate-800">
                {currentStudents} / {maxStudents} ({studentCapacityPct}%)
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  studentCapacityPct >= 95 ? 'bg-rose-500' : studentCapacityPct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${studentCapacityPct}%` }}
              />
            </div>
          </div>

          {/* Teachers Capacity */}
          <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-blue-600" />
                ظرفیت دبیران:
              </span>
              <span className="font-mono font-bold text-slate-800">
                {currentTeachers} / {maxTeachers} ({teacherCapacityPct}%)
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  teacherCapacityPct >= 95 ? 'bg-rose-500' : teacherCapacityPct >= 80 ? 'bg-amber-500' : 'bg-blue-500'
                }`}
                style={{ width: `${teacherCapacityPct}%` }}
              />
            </div>
          </div>

          {/* Counselors Capacity */}
          <div className="p-4 bg-slate-50/70 border border-slate-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4 text-purple-600" />
                ظرفیت مشاوران:
              </span>
              <span className="font-mono font-bold text-slate-800">
                {currentCounselors} / {maxCounselors} ({counselorCapacityPct}%)
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  counselorCapacityPct >= 95 ? 'bg-rose-500' : counselorCapacityPct >= 80 ? 'bg-amber-500' : 'bg-purple-500'
                }`}
                style={{ width: `${counselorCapacityPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Operational KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <StatsCard
          title="میانگین نمرات آزمون‌ها"
          value={kpis.exams?.averageScore !== null && kpis.exams?.averageScore !== undefined ? `${kpis.exams.averageScore}` : 'بدون آزمون'}
          subtitle={`از ۲۰ نمره (${kpis.exams?.attemptCount || 0} شرکت‌کننده)`}
          icon={<TrendingUp className="w-5 h-5" />}
          color="emerald"
        />
        <StatsCard
          title="درصد قبولی آزمون‌ها"
          value={kpis.exams?.passRate !== 'N/A' && kpis.exams?.passRate !== null && kpis.exams?.passRate !== undefined ? `${kpis.exams.passRate}%` : '—'}
          subtitle={`تعداد آزمون‌ها: ${kpis.exams?.totalExams || 0}`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          color="blue"
        />
        <StatsCard
          title="نرخ تحویل تکالیف"
          value={`${kpis.assignments?.submissionRate || 0}%`}
          subtitle={`${kpis.assignments?.submittedCount || 0} از ${kpis.assignments?.expectedSubmissions || 0}`}
          icon={<BookOpen className="w-5 h-5" />}
          color="purple"
        />
        <StatsCard
          title="تحقق برنامه مطالعاتی"
          value={kpis.counseling?.studyPlanCompletionRate !== 'N/A' && kpis.counseling?.studyPlanCompletionRate !== null && kpis.counseling?.studyPlanCompletionRate !== undefined ? `${kpis.counseling.studyPlanCompletionRate}%` : '—'}
          subtitle={`${kpis.counseling?.activeStudyPlans || 0} برنامه فعال`}
          icon={<CalendarCheck className="w-5 h-5" />}
          color="amber"
        />
        <StatsCard
          title="ساعات مطالعه ثبت‌شده"
          value={`${kpis.counseling?.totalStudyHours || 0}h`}
          subtitle={`${kpis.counseling?.totalWorkReports || 0} گزارش کار`}
          icon={<Clock className="w-5 h-5" />}
          color="indigo"
        />
      </div>

      {/* Visual Distributions: Assignments & Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assignment Status Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-purple-600" />
              <span>وضعیت پاسخ‌دهی به تکالیف درسی</span>
            </h4>
            <span className="text-xs font-mono font-bold text-slate-500">
              کل تکالیف: {kpis.assignments?.totalAssignments || 0}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Graded / Reviewed */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>تصحیح و نمره‌گذاری شده (Graded/Reviewed)</span>
                <span className="font-mono font-bold text-emerald-600">
                  {kpis.assignments?.gradedCount || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: totalAssignItems > 0 ? `${((kpis.assignments?.gradedCount || 0) / totalAssignItems) * 100}%` : '0%',
                  }}
                />
              </div>
            </div>

            {/* Submitted (Awaiting Review) */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>تحویل داده‌شده (در انتظار تصحیح)</span>
                <span className="font-mono font-bold text-blue-600">
                  {assignDist.SUBMITTED || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: totalAssignItems > 0 ? `${((assignDist.SUBMITTED || 0) / totalAssignItems) * 100}%` : '0%',
                  }}
                />
              </div>
            </div>

            {/* Late */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>تحویل با تاخیر (Late)</span>
                <span className="font-mono font-bold text-amber-600">
                  {kpis.assignments?.lateCount || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-amber-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: totalAssignItems > 0 ? `${((kpis.assignments?.lateCount || 0) / totalAssignItems) * 100}%` : '0%',
                  }}
                />
              </div>
            </div>

            {/* Pending */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>عدم تحویل / در انتظار ارسال دانش‌آموز</span>
                <span className="font-mono font-bold text-rose-600">
                  {kpis.assignments?.pendingCount || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-rose-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width:
                      kpis.assignments?.expectedSubmissions > 0
                        ? `${((kpis.assignments?.pendingCount || 0) / kpis.assignments.expectedSubmissions) * 100}%`
                        : '0%',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Study Plan Items Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-emerald-600" />
              <span>تحلیل فعالیت‌های برنامه‌های مطالعاتی</span>
            </h4>
            <span className="text-xs font-mono font-bold text-slate-500">
              کل فعالیت‌ها: {totalPlanItems}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Completed */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>تکمیل‌شده (Completed)</span>
                <span className="font-mono font-bold text-emerald-600">
                  {planDist.COMPLETED || 0} مورد ({totalPlanItems > 0 ? Math.round(((planDist.COMPLETED || 0) / totalPlanItems) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: totalPlanItems > 0 ? `${((planDist.COMPLETED || 0) / totalPlanItems) * 100}%` : '0%' }}
                />
              </div>
            </div>

            {/* In Progress */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>در حال مطالعه (In Progress)</span>
                <span className="font-mono font-bold text-blue-600">
                  {planDist.IN_PROGRESS || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: totalPlanItems > 0 ? `${((planDist.IN_PROGRESS || 0) / totalPlanItems) * 100}%` : '0%' }}
                />
              </div>
            </div>

            {/* Todo */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>در نوبت انجام (Todo)</span>
                <span className="font-mono font-bold text-slate-600">
                  {planDist.TODO || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-slate-400 h-2 rounded-full transition-all duration-500"
                  style={{ width: totalPlanItems > 0 ? `${((planDist.TODO || 0) / totalPlanItems) * 100}%` : '0%' }}
                />
              </div>
            </div>

            {/* Missed */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>عقب‌افتاده / انجام‌نشده (Missed)</span>
                <span className="font-mono font-bold text-rose-600">
                  {planDist.MISSED || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-rose-500 h-2 rounded-full transition-all duration-500"
                  style={{ width: totalPlanItems > 0 ? `${((planDist.MISSED || 0) / totalPlanItems) * 100}%` : '0%' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rule-Based Educational Review Indicators Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h4 className="font-bold text-slate-800 text-sm">
                شاخص‌های مبتنی بر قاعده جهت بررسی آموزشی (Educational Review Indicators)
              </h4>
              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-md text-[10px] font-bold">
                قاعده‌محور (Rule-Based)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              دانش‌آموزانی که بر اساس قوانین پیش‌فرض سامانه (تکالیف تحویل‌نشده ≥ ۲، فعالیت‌های عقب‌افتاده ≥ ۲، یا تحقق کمتر از ۵۰٪) برای بررسی آموزشی کادر نشاندار شده‌اند.
            </p>
          </div>
          <span className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold">
            {attention.needsAttentionCount || 0} مورد از {attention.totalEvaluated || 0} بررسی‌شده
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs min-w-[640px]">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="p-3.5">نام دانش‌آموز</th>
                <th className="p-3.5">پایه و رشته</th>
                <th className="p-3.5">دلایل بررسی آموزشی</th>
                <th className="p-3.5">تحقق برنامه مطالعاتی</th>
                <th className="p-3.5">تکالیف معوق</th>
                <th className="p-3.5">اقدام</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attention.students && attention.students.length > 0 ? (
                attention.students.map((st: any) => (
                  <tr key={st.studentProfileId} className="hover:bg-slate-50/70 transition">
                    <td className="p-3.5 font-bold text-slate-800">
                      {st.studentName}
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {st.gradeLevel} - {st.major}
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1">
                        {st.triggers?.map((trig: string, idx: number) => (
                          <span
                            key={idx}
                            className="inline-block px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-md text-[10px] font-medium"
                          >
                            {trig}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5 font-mono font-bold">
                      <span className={st.completionRate < 50 ? 'text-rose-600' : 'text-slate-700'}>
                        {st.completionRate}%
                      </span>
                    </td>
                    <td className="p-3.5 font-mono font-bold text-amber-600">
                      {st.pendingAssignmentsCount} تکلیف
                    </td>
                    <td className="p-3.5">
                      {onOpenStudent360 && (
                        <button
                          onClick={() => onOpenStudent360(st.studentProfileId)}
                          className="flex items-center gap-1 px-2.5 py-1 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg font-bold transition text-[11px]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>پرونده ۳۶۰ درجه</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-60" />
                    هیچ دانش‌آموزی در حال حاضر دارای شاخص نیازمند بازبینی آموزشی نیست.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comparative Class Analytics Table (Phase 9.3 Engine Integrated) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h4 className="font-bold text-slate-800 text-sm">ارزیابی تطبیقی کلاس‌های آموزشی مدرسه</h4>
          <p className="text-xs text-slate-400 mt-0.5">مقایسه نرخ تحویل تکالیف و درصد تحقق برنامه‌های درسی به تفکیک شعب</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs min-w-[640px]">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="p-3.5">نام کلاس</th>
                <th className="p-3.5">پایه تحصیلی</th>
                <th className="p-3.5">تعداد دانش‌آموزان</th>
                <th className="p-3.5">نرخ تحویل تکالیف</th>
                <th className="p-3.5">تحقق برنامه مطالعاتی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classesAnalytics.map((c: any) => (
                <tr key={c.classId} className="hover:bg-slate-50/70 transition">
                  <td className="p-3.5 font-bold text-slate-800">{c.className}</td>
                  <td className="p-3.5 text-slate-600">{c.gradeLevel}</td>
                  <td className="p-3.5 font-bold text-brand-600 font-mono">{c.studentCount} نفر</td>
                  <td className="p-3.5 font-bold text-indigo-600 font-mono">{c.submissionRate}%</td>
                  <td className="p-3.5 font-bold text-emerald-600 font-mono">{c.studyPlanCompletionRate}%</td>
                </tr>
              ))}
              {classesAnalytics.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    کلاسی برای نمایش ارزیابی ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Courses Analytics Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h4 className="font-bold text-slate-800 text-sm">تحلیل درسی و آزمون‌های موضوعی مدرسه</h4>
          <p className="text-xs text-slate-400 mt-0.5">بررسی حجم آزمون‌ها و ارسال تکالیف درسی در سطح مدرسه</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs min-w-[640px]">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="p-3.5">نام درس</th>
                <th className="p-3.5">کد درس</th>
                <th className="p-3.5">دانش‌آموزان منتسب</th>
                <th className="p-3.5">تعداد آزمون‌ها</th>
                <th className="p-3.5">تکالیف تحویل‌شده</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coursesAnalytics.map((co: any) => (
                <tr key={co.courseId} className="hover:bg-slate-50/70 transition">
                  <td className="p-3.5 font-bold text-slate-800">{co.courseName}</td>
                  <td className="p-3.5 font-mono text-slate-500">{co.courseCode || '—'}</td>
                  <td className="p-3.5 font-bold text-brand-600 font-mono">{co.studentCount} نفر</td>
                  <td className="p-3.5 font-mono text-indigo-600 font-bold">{co.examCount} آزمون</td>
                  <td className="p-3.5 font-mono text-emerald-600 font-bold">{co.submissionCount} پاسخ</td>
                </tr>
              ))}
              {coursesAnalytics.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    درسی ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
