'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Class, Assignment, Task, AssignmentSubmission } from '../../types';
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
  Layers,
  GraduationCap,
  BookOpen,
  CheckSquare,
  Plus,
  FileCheck,
  Calendar,
  Award,
  Edit2,
  Trash2,
  Eye,
  UserCheck,
  CalendarDays,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  MessagesSquare,
} from 'lucide-react';
import { translateTaskStatus, translateAssignmentStatus, formatDate } from '../../lib/utils';
import { ExamManagementView } from './ExamManagementView';
import { Student360Drawer } from './Student360Drawer';
import { TeacherManagementAnalyticsView } from './TeacherManagementAnalyticsView';
import { TimetableManagementView } from './TimetableManagementView';
import { CalendarView } from './CalendarView';
import { AttendanceManagementView } from './AttendanceManagementView';
import { LmsWorkspaceView } from './LmsWorkspaceView';
import { ChatConsultationModal } from '../chat/ChatConsultationModal';

export function TeacherView({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange?: (tab: string) => void;
}) {
  const [stats, setStats] = useState<any>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // Student 360 Drawer state
  const [student360Id, setStudent360Id] = useState<string | null>(null);
  const [isStudent360Open, setIsStudent360Open] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);

  const handleOpenStudent360 = (id: string) => {
    setStudent360Id(id);
    setIsStudent360Open(true);
  };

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

  // New assignment modal
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    classId: '',
    courseId: '',
    title: '',
    description: '',
    dueDate: '',
  });

  // Edit assignment modal
  const [isEditAssignmentModalOpen, setIsEditAssignmentModalOpen] = useState(false);
  const [editAssignment, setEditAssignment] = useState({
    id: '',
    classId: '',
    courseId: '',
    title: '',
    description: '',
    dueDate: '',
  });

  // Grade modal
  const [selectedSubmission, setSelectedSubmission] = useState<AssignmentSubmission | null>(null);
  const [gradeData, setGradeData] = useState({ score: 20, feedback: '', status: 'REVIEWED' });
  const [expandedSubmissions, setExpandedSubmissions] = useState<Record<string, boolean>>({});
  const [submissionFilter, setSubmissionFilter] = useState<'ALL' | 'UNGRADED' | 'GRADED'>('ALL');
  const [submissionSearch, setSubmissionSearch] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, classesData, coursesData, assignmentsData, tasksData] = await Promise.all([
        api.get<any>('/dashboard/stats'),
        api.get<Class[]>('/classes'),
        api.get<any[]>('/classes/courses'),
        api.get<Assignment[]>('/assignments'),
        api.get<Task[]>('/tasks?view=assigned'),
      ]);
      setStats(statsData);
      setClasses(classesData);
      setCourses(coursesData);
      setAssignments(assignmentsData);
      setTasks(tasksData);
      if (classesData.length > 0 && !newAssignment.classId) {
        setNewAssignment((prev) => ({
          ...prev,
          classId: classesData[0].id,
          courseId: coursesData.length > 0 ? coursesData[0].id : '',
        }));
      }
    } catch (err) {
      console.error('Error fetching teacher data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/assignments', newAssignment);
      setIsAssignmentModalOpen(false);
      setNewAssignment({
        classId: classes[0]?.id || '',
        courseId: courses[0]?.id || '',
        title: '',
        description: '',
        dueDate: '',
      });
      toast.success('تکلیف با موفقیت ایجاد شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت تکلیف');
    }
  };

  const handleOpenEditAssignment = (a: Assignment) => {
    setEditAssignment({
      id: a.id,
      classId: a.classId,
      courseId: a.courseId || '',
      title: a.title,
      description: a.description || '',
      dueDate: a.dueDate ? new Date(a.dueDate).toISOString().split('T')[0] : '',
    });
    setFormError(null);
    setIsEditAssignmentModalOpen(true);
  };

  const handleSaveEditAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/assignments/${editAssignment.id}`, {
        title: editAssignment.title,
        description: editAssignment.description,
        dueDate: editAssignment.dueDate ? new Date(editAssignment.dueDate).toISOString() : undefined,
        classId: editAssignment.classId,
        courseId: editAssignment.courseId || undefined,
      });
      setIsEditAssignmentModalOpen(false);
      toast.success('تکلیف با موفقیت ویرایش شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش تکلیف');
    }
  };

  const handleDeleteAssignment = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف یا بایگانی تکلیف',
      message: 'آیا از حذف این تکلیف اطمینان دارید؟ (در صورت وجود پاسخ، بایگانی خواهد شد)',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/assignments/${id}`);
          toast.success('تکلیف با موفقیت حذف یا بایگانی گردید');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف یا بایگانی تکلیف');
        }
      },
    });
  };

  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;
    try {
      await api.patch(`/assignments/submissions/${selectedSubmission.id}/grade`, gradeData);
      setSelectedSubmission(null);
      toast.success('نمره و بازخورد با موفقیت ثبت گردید');
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ثبت نمره');
    }
  };

  if (loading && !stats) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          title="کلاس‌های من"
          value={stats?.totalClasses || 0}
          icon={<Layers className="w-5 h-5" />}
          color="blue"
        />
        <StatsCard
          title="دانش‌آموزان تحت آموزش"
          value={stats?.totalStudents || 0}
          icon={<GraduationCap className="w-5 h-5" />}
          color="emerald"
        />
        <StatsCard
          title="تکالیف درسی تعریف‌شده"
          value={stats?.totalAssignments || 0}
          icon={<BookOpen className="w-5 h-5" />}
          color="purple"
        />
        <StatsCard
          title="تکالیف چشم‌انتظار تصحیح"
          value={stats?.pendingReviews || 0}
          icon={<FileCheck className="w-5 h-5" />}
          color={stats?.pendingReviews > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* OVERVIEW TAB: Executive Summary & Quick Actions */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Quick Actions Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={() => onTabChange?.('attendance')}
              className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-emerald-300 hover:shadow-xs transition text-right group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 group-hover:scale-105 transition-transform">
                  <UserCheck className="w-5 h-5" />
                </div>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-1 transition-transform" />
              </div>
              <h4 className="font-bold text-xs text-slate-800">ثبت حضور و غیاب</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">جلسات امروز کلاس‌ها</p>
            </button>

            <button
              type="button"
              onClick={() => onTabChange?.('exams')}
              className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-purple-300 hover:shadow-xs transition text-right group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-700 group-hover:scale-105 transition-transform">
                  <Award className="w-5 h-5" />
                </div>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-1 transition-transform" />
              </div>
              <h4 className="font-bold text-xs text-slate-800">آزمون‌ها و بانک سؤالات</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">طراحی و نمره‌دهی آزمون</p>
            </button>

            <button
              type="button"
              onClick={() => onTabChange?.('schedules')}
              className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-blue-300 hover:shadow-xs transition text-right group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-700 group-hover:scale-105 transition-transform">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-1 transition-transform" />
              </div>
              <h4 className="font-bold text-xs text-slate-800">برنامه هفتگی تدریس</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">ساعات و جلسات هفتگی</p>
            </button>

            <button
              type="button"
              onClick={() => onTabChange?.('analytics')}
              className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-amber-300 hover:shadow-xs transition text-right group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-700 group-hover:scale-105 transition-transform">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-1 transition-transform" />
              </div>
              <h4 className="font-bold text-xs text-slate-800">تحلیل و پایش آموزشی</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">میانگین و پیشرفت دروس</p>
            </button>

            <button
              type="button"
              onClick={() => setIsChatModalOpen(true)}
              className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-teal-300 hover:shadow-xs transition text-right group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-xl bg-teal-50 text-teal-700 group-hover:scale-105 transition-transform">
                  <MessagesSquare className="w-5 h-5" />
                </div>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-1 transition-transform" />
              </div>
              <h4 className="font-bold text-xs text-slate-800">گفتگو و رفع اشکال</h4>
              <p className="text-[10px] text-slate-400 mt-0.5">درخواست‌های چت دانش‌آموزان</p>
            </button>
          </div>

          {/* 2-Column Mini Snapshots */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Active Classes Snapshot */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">کلاس‌های فعال من</h3>
                    <p className="text-[10px] text-slate-400">شعب تدریس اختصاص‌یافته</p>
                  </div>
                </div>
                {onTabChange && (
                  <button
                    type="button"
                    onClick={() => onTabChange('classes')}
                    className="text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1 cursor-pointer"
                  >
                    <span>مشاهده همه</span>
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                )}
              </div>

              {classes.length === 0 ? (
                <EmptyState
                  title="هنوز کلاسی به شما اختصاص نیافته است"
                  description="پس از تخصیص کلاس توسط مدیریت مدرسه، لیست در این بخش نمایش داده می‌شود."
                  icon={<Layers className="w-6 h-6 text-slate-400" />}
                />
              ) : (
                <div className="space-y-2.5">
                  {classes.slice(0, 4).map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl border border-slate-200/70 bg-slate-50/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-800">{c.name}</div>
                        <div className="text-[10px] text-slate-500">پایه {c.gradeLevel} • {c.enrollments?.length || 0} دانش‌آموز</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {c.enrollments?.slice(0, 2).map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            onClick={() => handleOpenStudent360(e.student?.id || e.id)}
                            className="px-2 py-1 bg-white hover:bg-brand-50 border border-slate-200 rounded-lg text-[10px] font-medium text-slate-700 transition flex items-center gap-1 shadow-2xs cursor-pointer"
                            title="پرونده ۳۶۰ درجه"
                          >
                            <span>{e.student?.user?.firstName}</span>
                            <Eye className="w-3 h-3 text-slate-400" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Assignments Snapshot */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-purple-50 text-purple-700">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">تکالیف درسی اخیر</h3>
                    <p className="text-[10px] text-slate-400">وضعیت ارسال و پاسخ‌ها</p>
                  </div>
                </div>
                {onTabChange && (
                  <button
                    type="button"
                    onClick={() => onTabChange('assignments')}
                    className="text-xs font-bold text-brand-600 hover:text-brand-800 flex items-center gap-1 cursor-pointer"
                  >
                    <span>مشاهده همه</span>
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                )}
              </div>

              {assignments.length === 0 ? (
                <EmptyState
                  title="هنوز تکلیفی تعریف نشده است"
                  description="برای ارسال تمرین جدید به دانش‌آموزان از تب تکالیف اقدام فرمایید."
                  icon={<BookOpen className="w-6 h-6 text-slate-400" />}
                />
              ) : (
                <div className="space-y-2.5">
                  {assignments.slice(0, 4).map((a) => (
                    <div
                      key={a.id}
                      className="p-3 rounded-xl border border-slate-200/70 bg-slate-50/60 flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-800 line-clamp-1">{a.title}</div>
                        <div className="text-[10px] text-slate-500">
                          {a.course?.name || a.class?.name} • مهلت: {formatDate(a.dueDate)}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-slate-200 text-slate-700">
                        {a.submissions?.length || 0} پاسخ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Classes & Students List */}
      {activeTab === 'classes' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">کلاس‌ها و دانش‌آموزان من</h3>
            <p className="text-xs text-slate-400 mt-0.5">شعب درسی اختصاص یافته به این دبیر</p>
          </div>
          <div className="p-5 grid md:grid-cols-2 gap-4">
            {classes.map((c) => (
              <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 text-sm">{c.name}</h4>
                  <span className="text-[11px] px-2 py-0.5 bg-brand-100 text-brand-700 rounded-md font-semibold">
                    پایه {c.gradeLevel}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  تعداد دانش‌آموزان ثبت‌نامی: <span className="font-bold text-slate-700">{c.enrollments?.length || 0} نفر</span>
                </div>
                {c.enrollments && c.enrollments.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/60">
                    <p className="text-[11px] font-bold text-slate-600 mb-1.5">فهرست دانش‌آموزان:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {c.enrollments.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => handleOpenStudent360(e.student?.id || e.id)}
                          className="px-2 py-1 bg-white hover:bg-brand-50 hover:text-brand-700 hover:border-brand-300 border border-slate-200 rounded-lg text-xs text-slate-700 font-medium transition cursor-pointer flex items-center gap-1 group shadow-2xs"
                          title="مشاهده پرونده جامع ۳۶۰° دانش‌آموز"
                        >
                          <span>{e.student?.user?.firstName} {e.student?.user?.lastName}</span>
                          <Eye className="w-3 h-3 text-slate-400 group-hover:text-brand-600" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assignments and Submissions */}
      {activeTab === 'assignments' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-base">تکالیف درسی و بررسی پاسخ‌ها</h3>
              <p className="text-xs text-slate-400 mt-0.5">ایجاد تکلیف جدید و ثبت نمره و بازخورد به دانش‌آموزان</p>
            </div>
            <button
              onClick={() => {
                setFormError(null);
                setIsAssignmentModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>تعریف تکلیف جدید</span>
            </button>
          </div>

          <div className="p-5 space-y-4">
            {assignments.map((a) => (
              <div key={a.id} className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-slate-800 text-sm">{a.title}</h4>
                      {a.course && (
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md text-[10px] font-bold border border-indigo-200/60">
                          درس: {a.course.name}
                        </span>
                      )}
                      {a.status === 'ARCHIVED' && (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-bold border border-slate-200">
                          بایگانی‌شده
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{a.description}</p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="text-right sm:text-left text-xs text-slate-400">
                      <div>کلاس: {a.class?.name}</div>
                      <div>مهلت: {formatDate(a.dueDate)}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditAssignment(a)}
                        className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                        title="ویرایش تکلیف"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteAssignment(a.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="حذف یا بایگانی تکلیف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Submissions list with Accordion, Filter & Search */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSubmissions((prev) => ({
                          ...prev,
                          [a.id]: !prev[a.id],
                        }))
                      }
                      className="text-xs font-bold text-slate-700 flex items-center gap-2 hover:text-brand-600 transition"
                    >
                      <FileCheck className="w-4 h-4 text-brand-600" />
                      <span>پاسخ‌های ارسال شده ({a.submissions?.length || 0})</span>
                      {expandedSubmissions[a.id] ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                    {a.submissions && a.submissions.length > 0 && (
                      <span className="text-[11px] text-slate-400">
                        {a.submissions.filter((s) => s.score !== null && s.score !== undefined).length} تصحیح‌شده از {a.submissions.length}
                      </span>
                    )}
                  </div>

                  {expandedSubmissions[a.id] && (
                    <div className="space-y-3 mt-3">
                      {a.submissions && a.submissions.length > 0 ? (
                        <>
                          {/* Submissions Filter Toolbar */}
                          <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-50 rounded-xl border border-slate-200/80">
                            <div className="flex items-center gap-1">
                              {(['ALL', 'UNGRADED', 'GRADED'] as const).map((mode) => (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => setSubmissionFilter(mode)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                    submissionFilter === mode
                                      ? 'bg-white text-brand-600 shadow-2xs border border-slate-200'
                                      : 'text-slate-500 hover:text-slate-800'
                                  }`}
                                >
                                  {mode === 'ALL' ? 'همه' : mode === 'UNGRADED' ? 'در انتظار نمره' : 'نمره‌دهی شده'}
                                </button>
                              ))}
                            </div>
                            <div className="relative">
                              <input
                                type="text"
                                placeholder="جستجوی دانش‌آموز..."
                                value={submissionSearch}
                                onChange={(e) => setSubmissionSearch(e.target.value)}
                                className="pr-7 pl-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] focus:outline-none focus:ring-1 focus:ring-brand-500 w-40"
                              />
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1.5" />
                            </div>
                          </div>

                          <div className="space-y-2">
                            {a.submissions
                              .filter((sub) => {
                                if (submissionFilter === 'UNGRADED' && sub.score !== null && sub.score !== undefined) return false;
                                if (submissionFilter === 'GRADED' && (sub.score === null || sub.score === undefined)) return false;
                                if (submissionSearch) {
                                  const name = `${sub.student?.user?.firstName || ''} ${sub.student?.user?.lastName || ''}`.toLowerCase();
                                  if (!name.includes(submissionSearch.toLowerCase().trim())) return false;
                                }
                                return true;
                              })
                              .map((sub) => {
                                const statusInfo = translateAssignmentStatus(sub.status);
                                return (
                                  <div
                                    key={sub.id}
                                    className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs"
                                  >
                                    <div>
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-slate-800">
                                          {sub.student?.user?.firstName} {sub.student?.user?.lastName}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleOpenStudent360(sub.studentId || sub.student?.id || '')}
                                          className="p-1 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded transition cursor-pointer"
                                          title="مشاهده پرونده جامع ۳۶۰° دانش‌آموز"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                      <p className="text-slate-600 text-[11px] mt-1 line-clamp-1">{sub.content}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.bg} ${statusInfo.textCol}`}>
                                        {statusInfo.text}
                                      </span>
                                      {sub.score !== null && sub.score !== undefined && (
                                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                          نمره: {sub.score} / ۲۰
                                        </span>
                                      )}
                                      <button
                                        onClick={() => {
                                          setSelectedSubmission(sub);
                                          setGradeData({ score: sub.score ?? 18, feedback: sub.feedback ?? '', status: 'GRADED' });
                                        }}
                                        className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg font-bold text-[11px] transition shadow-2xs"
                                      >
                                        ثبت نمره و بازخورد
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400 italic">هنوز پاسخی برای این تکلیف ارسال نشده است.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Teacher Tasks */}
      {activeTab === 'tasks' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">تسک‌های ارجاع شده به دبیر</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[500px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">عنوان</th>
                  <th className="p-3.5">وضعیت</th>
                  <th className="p-3.5">مهلت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => {
                  const statusInfo = translateTaskStatus(t.status);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">{t.title}</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.bg} ${statusInfo.textCol}`}>
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500">{formatDate(t.dueDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Exams Management */}
      {activeTab === 'exams' && (
        <ExamManagementView userRole="TEACHER" />
      )}

      {/* Teacher Educational & Performance Analytics Dashboard (Phase 9.5) */}
      {activeTab === 'analytics' && (
        <TeacherManagementAnalyticsView
          onOpenStudent360={handleOpenStudent360}
        />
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

      {/* LMS Course Workspaces (Phase 14) */}
      {activeTab === 'lms' && (
        <LmsWorkspaceView userRole="TEACHER" onOpenStudent360={handleOpenStudent360} />
      )}

      {/* Create Assignment Modal */}
      <Modal isOpen={isAssignmentModalOpen} onClose={() => setIsAssignmentModalOpen(false)} title="تعریف تکلیف درسی جدید">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleCreateAssignment} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">کلاس مخاطب</label>
            <select
              value={newAssignment.classId}
              onChange={(e) => setNewAssignment({ ...newAssignment, classId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">درس مربوطه</label>
            <select
              value={newAssignment.courseId}
              onChange={(e) => setNewAssignment({ ...newAssignment, courseId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              <option value="">انتخاب درس (اختیاری)</option>
              {courses.map((cr) => (
                <option key={cr.id} value={cr.id}>{cr.name} ({cr.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان تکلیف</label>
            <input
              type="text"
              required
              value={newAssignment.title}
              onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
              placeholder="مثال: تمرین‌های درس ۲ فصل حد و پیوستگی"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">شرح و جزئیات تمرین</label>
            <textarea
              rows={3}
              required
              value={newAssignment.description}
              onChange={(e) => setNewAssignment({ ...newAssignment, description: e.target.value })}
              placeholder="حل تمرین‌های صفحات ۳۰ تا ۳۳ کتاب درسی و ارسال یادداشت پاسخ‌ها..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
          <div>
            <PersianDatePicker
              label="مهلت تحویل (شمسی)"
              value={newAssignment.dueDate}
              onChange={(val) => setNewAssignment({ ...newAssignment, dueDate: val })}
              placeholder="انتخاب مهلت تحویل..."
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-sm transition">
            ثبت و ارسال به کارتابل دانش‌آموزان کلاس
          </button>
        </form>
      </Modal>

      {/* Grade Submission Modal */}
      <Modal isOpen={!!selectedSubmission} onClose={() => setSelectedSubmission(null)} title="ثبت نمره و ارزیابی تکلیف">
        <form onSubmit={handleGradeSubmission} className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="font-bold text-slate-700">پاسخ دانش‌آموز:</span>
            <p className="mt-1 text-slate-800 leading-relaxed">{selectedSubmission?.content}</p>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">نمره کسب‌شده (از ۲۰)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="20"
              required
              value={gradeData.score}
              onChange={(e) => setGradeData({ ...gradeData, score: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-700"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">بازخورد و نکات اصلاحی دبیر</label>
            <textarea
              rows={3}
              value={gradeData.feedback}
              onChange={(e) => setGradeData({ ...gradeData, feedback: e.target.value })}
              placeholder="عالی بود، در حل سوال ۳ دقت بیشتری به بازه دامنه تابع داشته باشید."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm transition">
            تأیید نمره و ثبت در کارنامه
          </button>
        </form>
      </Modal>

      {/* Edit Assignment Modal */}
      <Modal isOpen={isEditAssignmentModalOpen} onClose={() => setIsEditAssignmentModalOpen(false)} title="ویرایش تکلیف درسی">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditAssignment} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">کلاس مخاطب</label>
            <select
              value={editAssignment.classId}
              onChange={(e) => setEditAssignment({ ...editAssignment, classId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">درس مربوطه</label>
            <select
              value={editAssignment.courseId}
              onChange={(e) => setEditAssignment({ ...editAssignment, courseId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              <option value="">انتخاب درس (اختیاری)</option>
              {courses.map((cr) => (
                <option key={cr.id} value={cr.id}>{cr.name} ({cr.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان تکلیف</label>
            <input
              type="text"
              required
              value={editAssignment.title}
              onChange={(e) => setEditAssignment({ ...editAssignment, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">شرح و جزئیات تمرین</label>
            <textarea
              rows={3}
              required
              value={editAssignment.description}
              onChange={(e) => setEditAssignment({ ...editAssignment, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>
          <div>
            <PersianDatePicker
              label="مهلت تحویل (شمسی)"
              value={editAssignment.dueDate}
              onChange={(val) => setEditAssignment({ ...editAssignment, dueDate: val })}
              placeholder="انتخاب مهلت تحویل..."
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات تکلیف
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

      <ChatConsultationModal
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
      />
    </div>
  );
}
