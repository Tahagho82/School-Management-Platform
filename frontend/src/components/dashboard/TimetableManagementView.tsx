'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { translateDayOfWeek } from '../../lib/utils';
import {
  CalendarDays,
  Clock,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Filter,
  Sparkles,
  Layers,
  GraduationCap,
  MapPin,
  RefreshCw,
  X,
} from 'lucide-react';

interface TimetableManagementProps {
  initialClassId?: string;
}

const DAYS_OF_WEEK = [
  'SATURDAY',
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
];

export function TimetableManagementView({ initialClassId }: TimetableManagementProps) {
  const { role, user } = useAuth();
  const canManage = role === 'SUPER_ADMIN' || role === 'SCHOOL_ADMIN';

  const [schedules, setSchedules] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState<string>(initialClassId || 'ALL');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('ALL');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [generateSubmitting, setGenerateSubmitting] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    classId: '',
    courseId: '',
    teacherId: '',
    dayOfWeek: 'SATURDAY',
    startTime: '08:00',
    endTime: '09:30',
    room: '',
    academicYear: '1403-1404',
  });

  // Generate Sessions Form State
  const todayStr = new Date().toISOString().split('T')[0];
  const nextMonthDate = new Date();
  nextMonthDate.setDate(nextMonthDate.getDate() + 30);
  const nextMonthStr = nextMonthDate.toISOString().split('T')[0];

  const [generateData, setGenerateData] = useState({
    startDate: todayStr,
    endDate: nextMonthStr,
    classId: '',
    academicYear: '1403-1404',
  });

  useEffect(() => {
    loadDependencies();
    loadSchedules();
  }, [selectedClassId, selectedTeacherId]);

  const loadDependencies = async () => {
    try {
      const [classesRes, coursesRes, usersRes] = await Promise.all([
        api.get<any>('/classes').catch(() => []),
        api.get<any>('/classes/courses').catch(() => []),
        api.get<any>('/users?role=TEACHER').catch(() => []),
      ]);

      const clsList = Array.isArray(classesRes) ? classesRes : classesRes?.items || [];
      const crsList = Array.isArray(coursesRes) ? coursesRes : coursesRes?.items || [];
      const usrList = Array.isArray(usersRes) ? usersRes : usersRes?.items || [];

      setClasses(clsList);
      setCourses(crsList);
      setTeachers(usrList);

      if (clsList.length > 0 && !formData.classId) {
        setFormData((prev) => ({ ...prev, classId: clsList[0].id }));
      }
      if (crsList.length > 0 && !formData.courseId) {
        setFormData((prev) => ({ ...prev, courseId: crsList[0].id }));
      }
      const primaryTeacher = usrList[0]?.teacherProfile?.id;
      if (primaryTeacher && !formData.teacherId) {
        setFormData((prev) => ({ ...prev, teacherId: primaryTeacher }));
      }
    } catch (err) {
      console.error('Failed to load timetable dependencies', err);
    }
  };

  const loadSchedules = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedClassId && selectedClassId !== 'ALL') params.append('classId', selectedClassId);
      if (selectedTeacherId && selectedTeacherId !== 'ALL') params.append('teacherId', selectedTeacherId);

      const res = await api.get<any[]>(`/schedules?${params.toString()}`);
      setSchedules(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error('Failed to load schedules', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    setCreateSubmitting(true);

    try {
      await api.post('/schedules', formData);
      setActionSuccess('برنامه کلاسی جدید با موفقیت ایجاد شد');
      setIsCreateModalOpen(false);
      loadSchedules();
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'خطا در ایجاد برنامه کلاسی (تداخل زمانی یا نامعتبر بودن)';
      setConflictError(Array.isArray(msg) ? msg.join(' - ') : msg);
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!window.confirm('آیا از حذف این برنامه هفتگی اطمینان دارید؟')) return;
    try {
      await api.delete(`/schedules/${id}`);
      setActionSuccess('برنامه هفتگی با موفقیت حذف شد');
      loadSchedules();
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: any) {
      alert(err?.message || 'خطا در حذف برنامه');
    }
  };

  const handleGenerateSessions = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerateSubmitting(true);
    try {
      const res: any = await api.post('/schedules/generate-sessions', {
        ...generateData,
        classId: generateData.classId || undefined,
      });
      setActionSuccess(res?.message || 'جلسات با موفقیت تولید شدند');
      setIsGenerateModalOpen(false);
      setTimeout(() => setActionSuccess(null), 5000);
    } catch (err: any) {
      alert(err?.message || 'خطا در تولید خودکار جلسات');
    } finally {
      setGenerateSubmitting(false);
    }
  };

  // Group schedules by dayOfWeek
  const schedulesByDay = useMemo(() => {
    const map: Record<string, any[]> = {};
    DAYS_OF_WEEK.forEach((d) => {
      map[d] = [];
    });
    schedules.forEach((s) => {
      if (map[s.dayOfWeek]) {
        map[s.dayOfWeek].push(s);
      }
    });
    // Sort each day's items by startTime
    Object.keys(map).forEach((d) => {
      map[d].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return map;
  }, [schedules]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-brand-600 font-bold text-sm">
            <CalendarDays className="w-5 h-5" />
            <span>برنامه هفتگی و جدول زمانی کلاس‌ها</span>
          </div>
          <p className="text-xs text-slate-500">
            مدیریت ساعات درسی، ساعات حضور دبیران، تقویم هفتگی و تولید خودکار جلسات کلاسی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <>
              <button
                onClick={() => setIsGenerateModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-2xl text-xs font-bold transition-all shadow-xs"
              >
                <Sparkles className="w-4 h-4 text-indigo-600" />
                تولید خودکار جلسات
              </button>
              <button
                onClick={() => {
                  setConflictError(null);
                  setIsCreateModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 text-white hover:bg-brand-700 rounded-2xl text-xs font-bold transition-all shadow-sm shadow-brand-500/20"
              >
                <Plus className="w-4 h-4" />
                افزودن زمان‌بندی جدید
              </button>
            </>
          )}
        </div>
      </div>

      {/* Success Notification Alert */}
      {actionSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs font-medium animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Filter className="w-4 h-4 text-slate-400" />
          فیلترهای جدول:
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-500">کلاس:</label>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-medium"
          >
            <option value="ALL">تمام کلاس‌ها</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.gradeLevel})
              </option>
            ))}
          </select>
        </div>

        {canManage && (
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500">دبیر:</label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-medium"
            >
              <option value="ALL">تمام دبیران</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.teacherProfile?.id || t.id}>
                  {t.firstName} {t.lastName} ({t.teacherProfile?.specialization || 'دبیر'})
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          onClick={loadSchedules}
          className="mr-auto text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-100 rounded-xl transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          بروزرسانی
        </button>
      </div>

      {/* Weekly Timetable Grid */}
      {isLoading ? (
        <div className="min-h-[300px] flex items-center justify-center bg-white rounded-3xl border border-slate-200/80">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs text-slate-500">در حال دریافت جدول برنامه هفتگی...</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
          {DAYS_OF_WEEK.map((day) => {
            const daySchedules = schedulesByDay[day] || [];
            const isToday = false; // Could highlight current Persian day if desired

            return (
              <div
                key={day}
                className="bg-white rounded-3xl border border-slate-200/80 p-3.5 flex flex-col gap-3 min-h-[350px] shadow-xs"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="font-black text-xs text-slate-800">
                    {translateDayOfWeek(day)}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {daySchedules.length} زنگ
                  </span>
                </div>

                <div className="flex-1 flex flex-col gap-2.5 overflow-y-auto">
                  {daySchedules.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-center p-3">
                      <span className="text-[11px] text-slate-400 font-medium">بدون کلاس</span>
                    </div>
                  ) : (
                    daySchedules.map((s) => (
                      <div
                        key={s.id}
                        className="group relative bg-gradient-to-br from-slate-50 to-white border border-slate-200/90 rounded-2xl p-3 shadow-xs hover:shadow-md transition-all hover:border-brand-300"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-xs text-slate-900 truncate">
                            {s.course?.name}
                          </span>
                          {canManage && (
                            <button
                              onClick={() => handleDeleteSchedule(s.id)}
                              className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 transition-opacity p-1 rounded-lg"
                              title="حذف زمان‌بندی"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="space-y-1 text-[11px] text-slate-500">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-brand-500 shrink-0" />
                            <span className="font-mono text-[10px] text-slate-700">
                              {s.startTime} - {s.endTime}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <Layers className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{s.class?.name}</span>
                          </div>

                          {s.teacher?.user && (
                            <div className="flex items-center gap-1">
                              <GraduationCap className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">
                                {s.teacher.user.firstName} {s.teacher.user.lastName}
                              </span>
                            </div>
                          )}

                          {s.room && (
                            <div className="flex items-center gap-1 text-[10px] text-indigo-600 font-medium">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span>{s.room}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create Schedule */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-800">تعریف زنگ درسی جدید</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {conflictError && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl flex items-start gap-2.5 text-rose-800 text-xs font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold mb-0.5">هشدار تداخل زمان‌بندی:</div>
                  <div>{conflictError}</div>
                </div>
              </div>
            )}

            <form onSubmit={handleCreateSchedule} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">کلاس درس:</label>
                  <select
                    value={formData.classId}
                    onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">درس:</label>
                  <select
                    value={formData.courseId}
                    onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">دبیر مدرس:</label>
                <select
                  value={formData.teacherId}
                  onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.teacherProfile?.id || t.id}>
                      {t.firstName} {t.lastName} ({t.teacherProfile?.specialization || 'دبیر'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">روز هفته:</label>
                  <select
                    value={formData.dayOfWeek}
                    onChange={(e) => setFormData({ ...formData, dayOfWeek: e.target.value })}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {translateDayOfWeek(d)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ساعت شروع:</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500 text-center font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ساعت پایان:</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500 text-center font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    اتاق / کلاس فیزیکی (اختیاری):
                  </label>
                  <input
                    type="text"
                    value={formData.room}
                    onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                    placeholder="مثال: اتاق ۱۰۲، کارگاه کامپیوتر"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">سال تحصیلی:</label>
                  <input
                    type="text"
                    value={formData.academicYear}
                    onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:ring-2 focus:ring-brand-500 font-mono text-center"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="px-5 py-2 bg-brand-600 text-white text-xs font-bold rounded-xl hover:bg-brand-700 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {createSubmitting ? 'در حال بررسی تداخل و ثبت...' : 'ثبت زمان‌بندی'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Generate Sessions */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-800">تولید خودکار جلسات تقویمی</h3>
              </div>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              سیستم بر اساس برنامه‌های هفتگی فعال، جلسات تاریخ‌دار را برای بازه زمانی مشخص شده ایجاد
              می‌کند و از ایجاد جلسات تکراری جلوگیری می‌نماید.
            </p>

            <form onSubmit={handleGenerateSessions} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  کلاس هدف (اختیاری):
                </label>
                <select
                  value={generateData.classId}
                  onChange={(e) => setGenerateData({ ...generateData, classId: e.target.value })}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                >
                  <option value="">تمام کلاس‌های فعال مدرسه</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">از تاریخ:</label>
                  <input
                    type="date"
                    value={generateData.startDate}
                    onChange={(e) =>
                      setGenerateData({ ...generateData, startDate: e.target.value })
                    }
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-center font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">تا تاریخ:</label>
                  <input
                    type="date"
                    value={generateData.endDate}
                    onChange={(e) =>
                      setGenerateData({ ...generateData, endDate: e.target.value })
                    }
                    required
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-center font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={generateSubmitting}
                  className="px-5 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition-all disabled:opacity-50"
                >
                  {generateSubmitting ? 'در حال تولید جلسات...' : 'تولید جلسات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
