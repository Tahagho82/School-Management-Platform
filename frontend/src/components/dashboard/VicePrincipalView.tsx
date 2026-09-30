'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Class, Task, User } from '../../types';
import { StatsCard } from '../ui/StatsCard';
import { DashboardSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { Layers, CheckSquare, GraduationCap, Briefcase, CheckCircle2, Clock, BookOpen, Users, Search, TrendingUp, AlertTriangle } from 'lucide-react';
import { translateTaskStatus, translatePriority, formatDate, translateRole } from '../../lib/utils';
import { ExamManagementView } from './ExamManagementView';
import { SchoolAdminParentManagement } from './SchoolAdminParentManagement';
import { Student360Drawer } from './Student360Drawer';
import { SchoolManagementAnalyticsView } from './SchoolManagementAnalyticsView';
import { TimetableManagementView } from './TimetableManagementView';
import { CalendarView } from './CalendarView';
import { AttendanceManagementView } from './AttendanceManagementView';
import { AcademicOperationsView } from './AcademicOperationsView';
import { LmsWorkspaceView } from './LmsWorkspaceView';

export function VicePrincipalView({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange?: (tab: string) => void;
}) {
  const [student360Id, setStudent360Id] = useState<string | null>(null);
  const [isStudent360Open, setIsStudent360Open] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [schoolAnalytics, setSchoolAnalytics] = useState<any>(null);
  const [classesAnalytics, setClassesAnalytics] = useState<any[]>([]);
  const [coursesAnalytics, setCoursesAnalytics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, classesData, tasksData, coursesData, staffData, schoolAnalyticsData, classesAnalyticsData, coursesAnalyticsData] = await Promise.all([
        api.get<any>('/dashboard/stats'),
        api.get<Class[]>('/classes'),
        api.get<Task[]>('/tasks?view=assigned'),
        api.get<any[]>('/classes/courses').catch(() => []),
        api.get<User[]>('/users').catch(() => []),
        api.get<any>('/analytics/school/overview').catch(() => null),
        api.get<any>('/analytics/classes').catch(() => null),
        api.get<any>('/analytics/courses').catch(() => null),
      ]);
      setStats(statsData);
      setClasses(classesData);
      setTasks(tasksData);
      setCourses(coursesData);
      setStaff(staffData);
      setSchoolAnalytics(schoolAnalyticsData);
      setClassesAnalytics(classesAnalyticsData?.items || []);
      setCoursesAnalytics(coursesAnalyticsData?.items || []);
    } catch (err) {
      console.error('Error fetching VP data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateStatus = async (taskId: string, newStatus: string) => {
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          title="دانش‌آموزان مدرسه"
          value={stats?.totalStudents || 0}
          icon={<GraduationCap className="w-5 h-5" />}
          color="emerald"
        />
        <StatsCard
          title="دبیران مدرسه"
          value={stats?.totalTeachers || 0}
          icon={<Briefcase className="w-5 h-5" />}
          color="blue"
        />
        <StatsCard
          title="کلاس‌های درس"
          value={stats?.totalClasses || 0}
          icon={<Layers className="w-5 h-5" />}
          color="purple"
        />
        <StatsCard
          title="تسک‌های محوله به من"
          value={stats?.myActiveTasks || 0}
          icon={<CheckSquare className="w-5 h-5" />}
          color="amber"
        />
      </div>

      {/* Executive Quick Actions */}
      {activeTab === 'overview' && onTabChange && (
        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-2xl p-4 text-white shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl">
              <Clock className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-white">دسترسی سریع نظارتی معاونت</h4>
              <p className="text-[11px] text-slate-300">بررسی سریع فرایندهای آموزشی، تقویم و حضور و غیاب امروز</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => onTabChange('attendance')}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition border border-white/10 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>پایش حضور و غیاب</span>
            </button>
            <button
              onClick={() => onTabChange('schedules')}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition border border-white/10 flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              <span>برنامه کلاسی</span>
            </button>
            <button
              onClick={() => onTabChange('lms')}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition border border-white/10 flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-purple-400" />
              <span>فضای یادگیری LMS</span>
            </button>
            <button
              onClick={() => onTabChange('academic-years')}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition border border-white/10 flex items-center gap-1.5"
            >
              <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
              <span>ساختار آموزشی</span>
            </button>
          </div>
        </div>
      )}

      {/* Classes list */}
      {(activeTab === 'classes' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">کلاس‌های آموزشی مدرسه</h3>
            <p className="text-xs text-slate-400 mt-0.5">نظارت بر شعب و آمار کلاسی</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">نام کلاس</th>
                  <th className="p-3.5">پایه</th>
                  <th className="p-3.5">دبیر مسئول</th>
                  <th className="p-3.5">تعداد دانش‌آموزان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-3.5 font-bold text-slate-800">{c.name}</td>
                    <td className="p-3.5 text-slate-600">{c.gradeLevel}</td>
                    <td className="p-3.5 text-slate-700">
                      {c.teacher?.user ? `${c.teacher.user.firstName} ${c.teacher.user.lastName}` : '—'}
                    </td>
                    <td className="p-3.5 font-bold text-slate-800">{c._count?.enrollments || 0} نفر</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tasks Table with interactive status change */}
      {(activeTab === 'tasks' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">کارتابل اقدامات و تسک‌های ارجاعی به معاونت</h3>
            <p className="text-xs text-slate-400 mt-0.5">تغییر وضعیت تسک‌ها پس از انجام کار</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">عنوان اقدام</th>
                  <th className="p-3.5">ارجاع‌دهنده</th>
                  <th className="p-3.5">اولویت</th>
                  <th className="p-3.5">وضعیت</th>
                  <th className="p-3.5">مهلت</th>
                  <th className="p-3.5">تغییر وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => {
                  const statusInfo = translateTaskStatus(t.status);
                  const prioInfo = translatePriority(t.priority);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">{t.title}</td>
                      <td className="p-3.5 text-slate-600">
                        {t.creator ? `${t.creator.firstName} ${t.creator.lastName}` : 'مدیریت'}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${prioInfo.bg} ${prioInfo.textCol}`}>
                          {prioInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.bg} ${statusInfo.textCol}`}>
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500">{formatDate(t.dueDate)}</td>
                      <td className="p-3.5">
                        <select
                          value={t.status}
                          onChange={(e) => handleUpdateStatus(t.id, e.target.value)}
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-medium focus:outline-none"
                        >
                          <option value="TODO">در انتظار</option>
                          <option value="IN_PROGRESS">در حال انجام</option>
                          <option value="COMPLETED">تکمیل شده</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View: Courses Oversight */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              <span>عناوین درسی مصوب مدرسه (نظارت معاونت)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">مشاهده ساختار دروس، تعداد تخصیص‌ها به معلمان و تکالیف مربوطه</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">نام درس</th>
                  <th className="p-3.5">کد درس</th>
                  <th className="p-3.5">تعداد کلاس‌های دارای تخصیص</th>
                  <th className="p-3.5">تکالیف درسی ثبت‌شده</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">
                      هیچ عنوانی درسی برای این مدرسه ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  courses.map((crs) => (
                    <tr key={crs.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-indigo-600" />
                        {crs.name}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">{crs.code}</td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-700">{crs._count?.classTeachers || 0} تخصیص</span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-700">{crs._count?.assignments || 0} تکلیف</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View: Staff & Student Oversight */}
      {activeTab === 'staff' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                <span>نظارت بر کادر آموزشی، مشاوران و دانش‌آموزان</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">مشاهده اسامی، نقش‌ها و مشخصات اعضای مدرسه</p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="جستجو نام یا کاربری..."
                className="pr-9 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-brand-500 focus:outline-none w-56"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">نام و نام خانوادگی</th>
                  <th className="p-3.5">نام کاربری</th>
                  <th className="p-3.5">نقش در سامانه</th>
                  <th className="p-3.5">تخصص / رشته</th>
                  <th className="p-3.5">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff
                  .filter((u) => {
                    if (!staffSearch) return true;
                    const full = `${u.firstName} ${u.lastName}`.toLowerCase();
                    return full.includes(staffSearch.toLowerCase()) || u.username.toLowerCase().includes(staffSearch.toLowerCase());
                  })
                  .map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">
                        {u.firstName} {u.lastName}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">@{u.username}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700 text-[11px]">
                          {translateRole(u.role)}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600 text-[11px]">
                        {u.role === 'STUDENT'
                          ? u.studentProfile?.major || 'عمومی'
                          : u.role === 'TEACHER'
                          ? u.teacherProfile?.specialization || 'عمومی'
                          : u.role === 'COUNSELOR'
                          ? u.counselorProfile?.specialization || 'مشاوره'
                          : '—'}
                      </td>
                      <td className="p-3.5">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            فعال
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                            غیرفعال
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Exams Management */}
      {activeTab === 'exams' && (
        <ExamManagementView userRole="VICE_PRINCIPAL" />
      )}

      {/* Vice Principal Educational & Management Analytics Dashboard (Phase 9.5) */}
      {activeTab === 'analytics' && (
        <SchoolManagementAnalyticsView
          userRole="VICE_PRINCIPAL"
          onOpenStudent360={(id) => {
            setStudent360Id(id);
            setIsStudent360Open(true);
          }}
        />
      )}

      {/* Parents Management */}
      {activeTab === 'parents' && (
        <SchoolAdminParentManagement />
      )}

      {/* Schedules Management (Phase 10) */}
      {activeTab === 'schedules' && (
        <TimetableManagementView />
      )}

      {/* Unified Calendar (Phase 10) */}
      {activeTab === 'calendar' && (
        <CalendarView />
      )}

      {/* Attendance Management (Phase 10) */}
      {activeTab === 'attendance' && (
        <AttendanceManagementView />
      )}

      {/* Academic Operations (Phase 13) */}
      {activeTab === 'academic-years' && (
        <AcademicOperationsView />
      )}

      {/* LMS Management (Phase 14) */}
      {activeTab === 'lms' && (
        <LmsWorkspaceView
          userRole="VICE_PRINCIPAL"
          onOpenStudent360={(id) => {
            setStudent360Id(id);
            setIsStudent360Open(true);
          }}
        />
      )}

      {/* Student 360 Profile Drawer */}
      <Student360Drawer
        studentId={student360Id}
        isOpen={isStudent360Open}
        onClose={() => setIsStudent360Open(false)}
      />
    </div>
  );
}
