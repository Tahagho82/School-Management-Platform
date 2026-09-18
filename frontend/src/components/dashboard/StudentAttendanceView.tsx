'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import {
  UserCheck,
  Calendar,
  Clock,
  Layers,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  Filter,
  RefreshCw,
  Search,
  ShieldAlert,
  User,
} from 'lucide-react';
import { formatDate, translateAttendanceStatus } from '../../lib/utils';

interface StudentAttendanceViewProps {
  studentId?: string;
  studentName?: string;
}

export function StudentAttendanceView({ studentId, studentName }: StudentAttendanceViewProps) {
  const { user, role } = useAuth();
  // Determine effective student profile ID:
  // If provided via props (ParentView or admin inspection), use it.
  // Otherwise if logged in user is a student, use user.studentProfile?.id || user.id.
  const effectiveStudentId = studentId || (role === 'STUDENT' ? (user?.studentProfile?.id || user?.id) : undefined);

  const [attendanceData, setAttendanceData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const fetchAttendance = async () => {
    if (!effectiveStudentId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<any>(`/attendance/students/${effectiveStudentId}`);
      setAttendanceData(res);
    } catch (err: any) {
      console.error('Failed to load student attendance:', err);
      setError(err.message || 'خطا در دریافت سوابق حضور و غیاب');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [effectiveStudentId]);

  const summary = attendanceData?.summary || {
    totalSessions: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    attendanceRate: null,
    reviewRecommended: false,
  };

  const records: any[] = attendanceData?.records || [];

  // Zero-division safe attendance rate label
  const attendanceRateDisplay = useMemo(() => {
    if (summary.totalSessions === 0 || summary.attendanceRate === null || summary.attendanceRate === undefined) {
      return 'N/A';
    }
    return `${summary.attendanceRate}%`;
  }, [summary]);

  // Filter records
  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const matchesStatus = statusFilter === 'ALL' || rec.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const courseName = rec.session?.course?.name?.toLowerCase() || '';
      const className = rec.session?.class?.name?.toLowerCase() || '';
      const notes = rec.notes?.toLowerCase() || '';
      const matchesSearch = !searchQuery || courseName.includes(q) || className.includes(q) || notes.includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [records, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span>کارنامه و گزارش حضور و غیاب</span>
                {studentName && (
                  <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-medium">
                    {studentName}
                  </span>
                )}
                <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-medium border border-indigo-200">
                  فاز ۱۰
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                مشاهده آمار تفکیکی حضور در جلسات درسی، غیبت‌ها، تأخیرها و بررسی شاخص‌های نظارتی
              </p>
            </div>
          </div>

          <button
            onClick={fetchAttendance}
            disabled={loading}
            className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition self-end md:self-center"
            title="تازه‌سازی"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-brand-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Non-diagnostic Educational Review Alert Banner */}
      {summary.reviewRecommended && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-black text-amber-950 block">نیازمند بررسی آموزشی (شاخص پایش):</span>
            <p className="leading-relaxed">
              بر اساس داده‌های ثبت‌شده، میزان غیبت یا نرخ حضور این دانش‌آموز کمتر از حد استاندارد است. این اعلان صرفاً یک شاخص آموزشی جهت پیگیری روند یادگیری و هماهنگی میان کادر مدرسه و اولیا بوده و جنبه تشخیصی ندارد.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-[11px] text-slate-500 font-semibold block">جلسات ثبت‌شده</span>
          <span className="text-xl font-black text-slate-900 mt-1 block">
            {summary.totalSessions} جلسه
          </span>
        </div>

        <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 shadow-2xs">
          <span className="text-[11px] text-emerald-700 font-semibold block">حضور کامل</span>
          <span className="text-xl font-black text-emerald-800 mt-1 block">
            {summary.presentCount}
          </span>
        </div>

        <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-200 shadow-2xs">
          <span className="text-[11px] text-rose-700 font-semibold block">غیبت غیرموجه</span>
          <span className="text-xl font-black text-rose-800 mt-1 block">
            {summary.absentCount}
          </span>
        </div>

        <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 shadow-2xs">
          <span className="text-[11px] text-amber-700 font-semibold block">تأخیر ورود</span>
          <span className="text-xl font-black text-amber-800 mt-1 block">
            {summary.lateCount}
          </span>
        </div>

        <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 shadow-2xs">
          <span className="text-[11px] text-blue-700 font-semibold block">غیبت موجه</span>
          <span className="text-xl font-black text-blue-800 mt-1 block">
            {summary.excusedCount}
          </span>
        </div>

        <div className="bg-indigo-50/70 p-4 rounded-2xl border border-indigo-200 shadow-2xs">
          <span className="text-[11px] text-indigo-700 font-semibold block">نرخ انضباط حضور</span>
          <span className="text-xl font-black text-indigo-900 mt-1 block">
            {attendanceRateDisplay}
          </span>
        </div>
      </div>

      {/* Attendance History Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Table Filter Bar */}
        <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 ml-1">
              <Filter className="w-3.5 h-3.5" />
              وضعیت:
            </span>
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              همه ({records.length})
            </button>
            <button
              onClick={() => setStatusFilter('PRESENT')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'PRESENT'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              حاضر ({summary.presentCount})
            </button>
            <button
              onClick={() => setStatusFilter('ABSENT')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'ABSENT'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
              }`}
            >
              غایب ({summary.absentCount})
            </button>
            <button
              onClick={() => setStatusFilter('LATE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'LATE'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              تأخیر ({summary.lateCount})
            </button>
            <button
              onClick={() => setStatusFilter('EXCUSED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === 'EXCUSED'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
              }`}
            >
              موجه ({summary.excusedCount})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              placeholder="جستجو در درس یا توضیحات..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-9 pl-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 w-64"
            />
          </div>
        </div>

        {/* Records Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs min-w-[640px]">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3.5">تاریخ جلسه</th>
                <th className="p-3.5">ساعت</th>
                <th className="p-3.5">درس</th>
                <th className="p-3.5">کلاس / دبیر</th>
                <th className="p-3.5 text-center">وضعیت حضور</th>
                <th className="p-3.5">توضیحات و یادداشت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-600" />
                    در حال بارگذاری سوابق حضور و غیاب...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    {records.length === 0
                      ? 'هنوز سابقه‌ای از حضور و غیاب برای این دانش‌آموز ثبت نشده است.'
                      : 'موردی با این فیلتر یا جستجو یافت نشد.'}
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec) => {
                  const statusInfo = translateAttendanceStatus(rec.status);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">
                        {formatDate(rec.session?.sessionDate)}
                      </td>
                      <td className="p-3.5 text-slate-600 font-mono">
                        {rec.session?.startTime} - {rec.session?.endTime}
                      </td>
                      <td className="p-3.5 font-bold text-brand-700">
                        {rec.session?.course?.name || 'جلسه عمومی'}
                      </td>
                      <td className="p-3.5 text-slate-600">
                        <div>{rec.session?.class?.name || '—'}</div>
                        {rec.session?.teacher?.user && (
                          <div className="text-[11px] text-slate-400">
                            {rec.session.teacher.user.firstName} {rec.session.teacher.user.lastName}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusInfo.bg} ${statusInfo.textCol} ${statusInfo.border}`}
                        >
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500">
                        {rec.notes ? (
                          <span className="bg-slate-50 px-2 py-1 rounded-md border border-slate-200/60">
                            {rec.notes}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
