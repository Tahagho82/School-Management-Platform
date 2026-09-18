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
  CheckSquare,
  Award,
  Filter,
  RotateCw,
  GraduationCap,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileCheck,
} from 'lucide-react';

interface TeacherManagementProps {
  onOpenStudent360?: (studentProfileId: string) => void;
}

export function TeacherManagementAnalyticsView({ onOpenStudent360 }: TeacherManagementProps) {
  const [data, setData] = useState<any>(null);
  const [classesList, setClassesList] = useState<any[]>([]);
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();

  // Filters
  const [timeRange, setTimeRange] = useState<string>('all_time');
  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('ALL');

  const fetchTeacherData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params: any = {};
      if (timeRange && timeRange !== 'all_time') params.timeRange = timeRange;
      if (selectedClassId && selectedClassId !== 'ALL') params.classId = selectedClassId;
      if (selectedCourseId && selectedCourseId !== 'ALL') params.courseId = selectedCourseId;

      const [mgmtRes, classesRes, coursesRes] = await Promise.all([
        api.get<any>('/dashboard/management/teacher', { params }),
        api.get<any[]>('/classes').catch(() => []),
        api.get<any[]>('/classes/courses').catch(() => []),
      ]);

      setData(mgmtRes);
      setClassesList(classesRes || []);
      setCoursesList(coursesRes || []);

      if (isManualRefresh) {
        toast.success('شاخص‌های عملکرد دبیر به‌روزرسانی شد');
      }
    } catch (err: any) {
      console.error('Error fetching teacher management data', err);
      toast.error(err?.message || 'خطا در بارگذاری داده‌های ارزیابی دبیر');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTeacherData();
  }, [timeRange, selectedClassId, selectedCourseId]);

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const subDist = charts.submissionStatusDistribution || {};
  const totalSubmissions = Object.values(subDist).reduce((a: number, b: any) => a + (Number(b) || 0), 0) as number;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-purple-950 text-white rounded-3xl p-6 shadow-md border border-purple-800/40 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
            <TrendingUp className="w-6 h-6 text-purple-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold">میز تحلیل عملکرد و ارزیابی آموزشی دبیر</h3>
              <span className="px-2 py-0.5 bg-purple-500/30 text-purple-200 border border-purple-400/30 rounded-full text-[10px] font-mono">
                Teacher Intelligence
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              پایش تکالیف، مشارکت کلاسی، آزمون‌های برگزار شده و پیشرفت تحصیلی دانش‌آموزان در دروس شما
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 bg-white/10 border border-white/15 rounded-xl text-xs font-bold text-slate-200 flex items-center gap-2">
            <span>دانش‌آموزان تحت تدریس:</span>
            <span className="font-mono text-white text-sm font-black">{kpis.totalStudentsCount || 0} نفر</span>
          </div>
          {kpis.pendingSubmissionsCount > 0 && (
            <div className="px-3.5 py-2 bg-amber-500/20 border border-amber-400/40 rounded-xl text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <span>{kpis.pendingSubmissionsCount} تکلیف نیازمند تصحیح</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <Filter className="w-4 h-4 text-purple-600" />
            <span>فیلترهای گزارش:</span>
          </div>

          {/* Time Range Filter */}
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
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
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
          >
            <option value="ALL">همه کلاس‌های من</option>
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
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500"
          >
            <option value="ALL">همه دروس من</option>
            {coursesList.map((crs) => (
              <option key={crs.id} value={crs.id}>
                {crs.name} ({crs.code || 'بدون کد'})
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => fetchTeacherData(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition disabled:opacity-50"
        >
          <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>به‌روزرسانی</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          title="کلاس‌های تحت تدریس"
          value={kpis.myClassesCount || 0}
          subtitle={`${kpis.myCoursesCount || 0} عنوان درس`}
          icon={<Layers className="w-5 h-5" />}
          color="purple"
        />
        <StatsCard
          title="تکالیف ثبت‌شده"
          value={kpis.totalAssignmentsCount || 0}
          subtitle={`${kpis.pendingSubmissionsCount || 0} مورد در انتظار تصحیح`}
          icon={<BookOpen className="w-5 h-5" />}
          color={kpis.pendingSubmissionsCount > 0 ? 'amber' : 'blue'}
        />
        <StatsCard
          title="میانگین نمرات آزمون‌ها"
          value={kpis.averageExamScore !== null && kpis.averageExamScore !== undefined ? `${kpis.averageExamScore} از ۲۰` : 'بدون آزمون'}
          subtitle={`${kpis.completedExamsCount || 0} آزمون تصحیح‌شده`}
          icon={<Award className="w-5 h-5" />}
          color="emerald"
        />
        <StatsCard
          title="آزمون‌های برنامه‌ریزی‌شده"
          value={kpis.upcomingExamsCount || 0}
          subtitle="در انتظار برگزاری"
          icon={<FileCheck className="w-5 h-5" />}
          color="indigo"
        />
      </div>

      {/* Visual Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assignment Submission Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-purple-600" />
              <span>وضعیت پاسخ‌ها و تصحیح تکالیف</span>
            </h4>
            <span className="text-xs font-mono font-bold text-slate-500">
              کل ارسال‌ها: {totalSubmissions}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {/* Graded / Reviewed */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>تصحیح و نمره‌گذاری شده (Graded/Reviewed)</span>
                <span className="font-mono font-bold text-emerald-600">
                  {(subDist.GRADED || 0) + (subDist.REVIEWED || 0)} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width:
                      totalSubmissions > 0
                        ? `${(((subDist.GRADED || 0) + (subDist.REVIEWED || 0)) / totalSubmissions) * 100}%`
                        : '0%',
                  }}
                />
              </div>
            </div>

            {/* Submitted (Pending Review) */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>در انتظار تصحیح (Submitted)</span>
                <span className="font-mono font-bold text-amber-600">
                  {subDist.SUBMITTED || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-amber-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: totalSubmissions > 0 ? `${((subDist.SUBMITTED || 0) / totalSubmissions) * 100}%` : '0%',
                  }}
                />
              </div>
            </div>

            {/* Late */}
            <div>
              <div className="flex justify-between font-medium text-slate-700 mb-1">
                <span>تحویل با تاخیر (Late)</span>
                <span className="font-mono font-bold text-rose-600">
                  {subDist.LATE || 0} مورد
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className="bg-rose-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: totalSubmissions > 0 ? `${((subDist.LATE || 0) / totalSubmissions) * 100}%` : '0%',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Students per Class Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-600" />
              <span>توزیع دانش‌آموزان در کلاس‌های شما</span>
            </h4>
            <span className="text-xs font-mono font-bold text-slate-500">
              کل دانش‌آموزان: {kpis.totalStudentsCount || 0}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            {charts.studentsByClass && charts.studentsByClass.length > 0 ? (
              charts.studentsByClass.map((c: any) => (
                <div key={c.classId}>
                  <div className="flex justify-between font-medium text-slate-700 mb-1">
                    <span>کلاس {c.className}</span>
                    <span className="font-mono font-bold text-purple-600">{c.studentCount} دانش‌آموز</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                      style={{
                        width:
                          kpis.totalStudentsCount > 0 ? `${(c.studentCount / kpis.totalStudentsCount) * 100}%` : '0%',
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-slate-400">کلاسی یافت نشد</div>
            )}
          </div>
        </div>
      </div>

      {/* Exam Scores Performance Table */}
      {charts.examScoresByExam && charts.examScoresByExam.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h4 className="font-bold text-slate-800 text-sm">ارزیابی نمرات آزمون‌های برگزارشده</h4>
            <p className="text-xs text-slate-400 mt-0.5">میانگین نمرات و تعداد شرکت‌کنندگان در آزمون‌های دروس شما</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">عنوان آزمون</th>
                  <th className="p-3.5">تعداد شرکت‌کنندگان</th>
                  <th className="p-3.5">میانگین نمره کلاسی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {charts.examScoresByExam.map((e: any) => (
                  <tr key={e.examId} className="hover:bg-slate-50/70 transition">
                    <td className="p-3.5 font-bold text-slate-800">{e.title}</td>
                    <td className="p-3.5 font-mono text-purple-600 font-bold">{e.submissionCount} پاسخ</td>
                    <td className="p-3.5 font-mono font-bold">
                      {e.averageScore !== null && e.averageScore !== undefined ? (
                        <span className={e.averageScore >= 12 ? 'text-emerald-600' : 'text-rose-600'}>
                          {e.averageScore} از ۲۰
                        </span>
                      ) : (
                        <span className="text-slate-400">بدون نمره</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
