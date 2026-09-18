'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import {
  UserCheck,
  Calendar,
  Layers,
  Clock,
  CheckCircle2,
  AlertCircle,
  Save,
  Users,
  Search,
  Check,
  X,
  AlertTriangle,
  Info,
  RefreshCw,
  Plus,
  BookOpen,
} from 'lucide-react';
import { formatDate, translateAttendanceStatus } from '../../lib/utils';

export function AttendanceManagementView() {
  const { role, user } = useAuth();
  const isTeacher = role === 'TEACHER';

  // Filters & selections
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');

  // Roster & Attendance state
  const [roster, setRoster] = useState<any[]>([]);
  const [sessionMeta, setSessionMeta] = useState<any>(null);
  const [initialSummary, setInitialSummary] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // UI state
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Fetch Classes on mount
  useEffect(() => {
    const fetchClasses = async () => {
      setLoadingClasses(true);
      try {
        const res = await api.get<any[]>('/classes');
        const list = Array.isArray(res) ? res : (res as any)?.items || [];
        setClasses(list);
        if (list.length > 0 && !selectedClassId) {
          setSelectedClassId(list[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch classes:', err);
      } finally {
        setLoadingClasses(false);
      }
    };
    fetchClasses();
  }, []);

  // 2. Fetch sessions when class or date changes
  useEffect(() => {
    if (!selectedClassId) {
      setSessions([]);
      setSelectedSessionId('');
      return;
    }

    const fetchSessions = async () => {
      setLoadingSessions(true);
      try {
        const res = await api.get<any[]>(
          `/sessions?classId=${selectedClassId}&date=${selectedDate}`
        );
        const list = Array.isArray(res) ? res : (res as any)?.items || [];
        setSessions(list);
        if (list.length > 0) {
          setSelectedSessionId(list[0].id);
        } else {
          setSelectedSessionId('');
          setRoster([]);
          setSessionMeta(null);
          setInitialSummary(null);
        }
      } catch (err) {
        console.error('Failed to fetch sessions:', err);
        setSessions([]);
        setSelectedSessionId('');
      } finally {
        setLoadingSessions(false);
      }
    };
    fetchSessions();
  }, [selectedClassId, selectedDate]);

  // 3. Fetch session roster when session changes
  useEffect(() => {
    if (!selectedSessionId) {
      setRoster([]);
      setSessionMeta(null);
      setInitialSummary(null);
      return;
    }

    const fetchRoster = async () => {
      setLoadingRoster(true);
      setErrorMessage(null);
      try {
        const res = await api.get<any>(`/attendance/sessions/${selectedSessionId}`);
        setSessionMeta(res.session);
        setInitialSummary(res.summary);
        // Default unassigned students to PRESENT for quick recording
        const initialRoster = (res.roster || []).map((item: any) => ({
          ...item,
          status: item.status || 'PRESENT',
          notes: item.notes || '',
        }));
        setRoster(initialRoster);
      } catch (err: any) {
        setErrorMessage(err.message || 'خطا در بارگذاری لیست حضور و غیاب');
      } finally {
        setLoadingRoster(false);
      }
    };
    fetchRoster();
  }, [selectedSessionId]);

  // Handle single student status change
  const handleStatusChange = (studentId: string, status: string) => {
    setRoster((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, status } : item))
    );
  };

  // Handle note change
  const handleNoteChange = (studentId: string, notes: string) => {
    setRoster((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, notes } : item))
    );
  };

  // Bulk actions
  const handleMarkAll = (status: string) => {
    setRoster((prev) => prev.map((item) => ({ ...item, status })));
  };

  // Compute live summary stats
  const liveSummary = useMemo(() => {
    const total = roster.length;
    if (total === 0) {
      return {
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
        attendanceRate: 'N/A',
      };
    }
    const present = roster.filter((r) => r.status === 'PRESENT').length;
    const absent = roster.filter((r) => r.status === 'ABSENT').length;
    const late = roster.filter((r) => r.status === 'LATE').length;
    const excused = roster.filter((r) => r.status === 'EXCUSED').length;
    const rate = Math.round((present / total) * 100);

    return {
      total,
      present,
      absent,
      late,
      excused,
      attendanceRate: `${rate}%`,
    };
  }, [roster]);

  // Submit attendance records
  const handleSubmitAttendance = async () => {
    if (!selectedSessionId || roster.length === 0) return;
    setSubmitting(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const payload = {
        records: roster.map((r) => ({
          studentId: r.studentId,
          status: r.status,
          notes: r.notes ? r.notes.trim() : undefined,
        })),
      };

      const res = await api.post<any>(`/attendance/sessions/${selectedSessionId}/bulk`, payload);
      setSuccessMessage(
        `حضور و غیاب جلسه با موفقیت ثبت شد (${res.processedCount || roster.length} دانش‌آموز).`
      );
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      setErrorMessage(err.message || 'خطا در ثبت نهایی حضور و غیاب');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter roster by student name/code
  const filteredRoster = useMemo(() => {
    if (!searchQuery) return roster;
    const q = searchQuery.toLowerCase();
    return roster.filter(
      (r) =>
        (r.studentName && r.studentName.toLowerCase().includes(q)) ||
        (r.studentNumber && r.studentNumber.includes(q)) ||
        (r.nationalCode && r.nationalCode.includes(q))
    );
  }, [roster, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-xs">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span>ثبت و نظارت بر حضور و غیاب کلاسی</span>
                <span className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full font-medium border border-emerald-200">
                  فاز ۱۰
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                ثبت وضعیت لحظه‌ای حضور، غیبت، تأخیر و موجه برای جلسات روزانه کلاس‌های آموزشی
              </p>
            </div>
          </div>

          {/* Quick Info */}
          <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-200">
            <Clock className="w-4 h-4 text-brand-600" />
            <span>امروز: {formatDate(new Date().toISOString())}</span>
          </div>
        </div>

        {/* Selection Bar: Class, Date, Session */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          {/* Class Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              انتخاب کلاس:
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={loadingClasses}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-brand-500 transition"
            >
              {classes.length === 0 ? (
                <option value="">کلاسی یافت نشد</option>
              ) : (
                classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.gradeLevel})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Date Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              تاریخ جلسه:
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-brand-500 transition font-mono"
            />
          </div>

          {/* Session Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              جلسه کلاسی:
            </label>
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              disabled={loadingSessions || sessions.length === 0}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-brand-500 transition"
            >
              {loadingSessions ? (
                <option value="">در حال جستجوی جلسات...</option>
              ) : sessions.length === 0 ? (
                <option value="">جلسه‌ای برای این تاریخ یافت نشد</option>
              ) : (
                sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.course?.name || 'جلسه عمومی'} ({s.startTime} - {s.endTime})
                    {s.room ? ` - ${s.room}` : ''}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </div>

      {/* Success / Error Alerts */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-800 font-bold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-xs text-rose-800 font-bold">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* No Sessions Empty State */}
      {!loadingSessions && sessions.length === 0 && selectedClassId && (
        <div className="bg-white rounded-3xl p-10 border border-slate-200/80 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 mx-auto">
            <Calendar className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800">
              هیچ جلسه کلاسی برای تاریخ {selectedDate} تعریف نشده است
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              برای ثبت حضور و غیاب، ابتدا باید جلسات بر اساس برنامه هفتگی در بخش «برنامه هفتگی و کلاسی» تولید شوند یا یک جلسه مستقل ایجاد گردد.
            </p>
          </div>
        </div>
      )}

      {/* Session Details & Attendance Table */}
      {selectedSessionId && (
        <div className="space-y-5">
          {/* Summary KPIs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] text-slate-500 font-semibold block">کل دانش‌آموزان</span>
              <span className="text-lg font-black text-slate-800 mt-1 block">
                {liveSummary.total} نفر
              </span>
            </div>

            <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 shadow-2xs">
              <span className="text-[11px] text-emerald-700 font-semibold block">حاضرین</span>
              <span className="text-lg font-black text-emerald-800 mt-1 block">
                {liveSummary.present} نفر
              </span>
            </div>

            <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-200 shadow-2xs">
              <span className="text-[11px] text-rose-700 font-semibold block">غایبین</span>
              <span className="text-lg font-black text-rose-800 mt-1 block">
                {liveSummary.absent} نفر
              </span>
            </div>

            <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 shadow-2xs">
              <span className="text-[11px] text-amber-700 font-semibold block">تأخیر</span>
              <span className="text-lg font-black text-amber-800 mt-1 block">
                {liveSummary.late} نفر
              </span>
            </div>

            <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 shadow-2xs">
              <span className="text-[11px] text-blue-700 font-semibold block">موجه</span>
              <span className="text-lg font-black text-blue-800 mt-1 block">
                {liveSummary.excused} نفر
              </span>
            </div>

            <div className="bg-indigo-50/70 p-4 rounded-2xl border border-indigo-200 shadow-2xs">
              <span className="text-[11px] text-indigo-700 font-semibold block">نرخ حضور</span>
              <span className="text-lg font-black text-indigo-900 mt-1 block">
                {liveSummary.attendanceRate}
              </span>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Table Action Header */}
            <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="جستجوی نام یا شماره دانش‌آموز..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pr-9 pl-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500 w-64"
                  />
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  نمایش {filteredRoster.length} از {roster.length} دانش‌آموز
                </span>
              </div>

              {/* Quick Bulk Marking Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleMarkAll('PRESENT')}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>همه حاضر</span>
                </button>
                <button
                  onClick={() => handleMarkAll('ABSENT')}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>همه غایب</span>
                </button>
              </div>
            </div>

            {/* Roster Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs min-w-[640px]">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5 w-12 text-center">ردیف</th>
                    <th className="p-3.5">نام دانش‌آموز</th>
                    <th className="p-3.5">کد ملی / شماره دانش‌آموزی</th>
                    <th className="p-3.5 text-center">وضعیت حضور</th>
                    <th className="p-3.5">توضیحات و یادداشت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingRoster ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-600" />
                        در حال بارگذاری لیست دانش‌آموزان...
                      </td>
                    </tr>
                  ) : filteredRoster.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        دانش‌آموزی با این مشخصات یافت نشد یا کلاسی فاقد دانش‌آموز ثبت‌نامی است.
                      </td>
                    </tr>
                  ) : (
                    filteredRoster.map((item, idx) => (
                      <tr key={item.studentId} className="hover:bg-slate-50/70 transition">
                        <td className="p-3.5 text-center text-slate-400 font-mono">
                          {idx + 1}
                        </td>
                        <td className="p-3.5 font-bold text-slate-800">
                          {item.studentName}
                        </td>
                        <td className="p-3.5 text-slate-500 font-mono">
                          {item.studentNumber || item.nationalCode || '—'}
                        </td>
                        <td className="p-3.5 text-center">
                          {/* 4 Status Toggle Buttons */}
                          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl gap-1">
                            <button
                              type="button"
                              onClick={() => handleStatusChange(item.studentId, 'PRESENT')}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                                item.status === 'PRESENT'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-emerald-700'
                              }`}
                            >
                              حاضر
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(item.studentId, 'ABSENT')}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                                item.status === 'ABSENT'
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-rose-700'
                              }`}
                            >
                              غایب
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(item.studentId, 'LATE')}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                                item.status === 'LATE'
                                  ? 'bg-amber-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-amber-700'
                              }`}
                            >
                              تأخیر
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStatusChange(item.studentId, 'EXCUSED')}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                                item.status === 'EXCUSED'
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-blue-700'
                              }`}
                            >
                              موجه
                            </button>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <input
                            type="text"
                            placeholder="علت تأخیر یا غیبت..."
                            value={item.notes || ''}
                            onChange={(e) => handleNoteChange(item.studentId, e.target.value)}
                            className="w-full max-w-xs px-2.5 py-1 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-xs focus:outline-hidden focus:ring-1 focus:ring-brand-500 transition"
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Submit Bar */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-brand-600" />
                <span>
                  با کلیک روی دکمه ذخیره، وضعیت حضور تمامی دانش‌آموزان به صورت قطعی و با حفظ لاگ حسابرسی ثبت می‌گردد.
                </span>
              </div>

              <button
                onClick={handleSubmitAttendance}
                disabled={submitting || roster.length === 0}
                className="w-full sm:w-auto px-6 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>در حال ذخیره...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>ثبت نهایی حضور و غیاب</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
