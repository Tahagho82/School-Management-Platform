'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useToast } from '../ui/Toast';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { formatDate } from '../../lib/utils';
import {
  BookOpen,
  Layers,
  FileCheck,
  CheckCircle,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  FileText,
  Link as LinkIcon,
  Video,
  Download,
  ExternalLink,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Award,
  AlertCircle,
  Eye,
  GraduationCap,
  Sparkles,
  Share2,
} from 'lucide-react';

interface LmsWorkspaceViewProps {
  userRole: 'TEACHER' | 'STUDENT' | 'PARENT' | 'SCHOOL_ADMIN' | 'SUPER_ADMIN' | 'VICE_PRINCIPAL' | 'COUNSELOR';
  studentId?: string; // Optional student profile ID for parent or 360 view
  onOpenStudent360?: (studentId: string) => void;
}

export function LmsWorkspaceView({
  userRole,
  studentId,
  onOpenStudent360,
}: LmsWorkspaceViewProps) {
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'content' | 'assignments' | 'progress'>('content');
  const [classes, setClasses] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [expandedLessons, setExpandedLessons] = useState<Record<string, boolean>>({});
  const [progressStats, setProgressStats] = useState<any | null>(null);

  // Modals state
  const [isInitModalOpen, setIsInitModalOpen] = useState(false);
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isGradeModalOpen, setIsGradeModalOpen] = useState(false);

  // Editing / active items
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [editingModule, setEditingModule] = useState<any | null>(null);
  const [editingLesson, setEditingLesson] = useState<any | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<any | null>(null);
  const [selectedAssignment, setSelectedAssignment] = useState<any | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<any | null>(null);

  // Forms data
  const [initForm, setInitForm] = useState({ classId: '', courseId: '', description: '', syllabus: '' });
  const [moduleForm, setModuleForm] = useState({ title: '', description: '', orderIndex: 0, isPublished: true });
  const [lessonForm, setLessonForm] = useState({ title: '', content: '', orderIndex: 0, isPublished: true });
  const [materialForm, setMaterialForm] = useState({
    title: '',
    type: 'TEXT' as 'TEXT' | 'FILE' | 'VIDEO' | 'LINK',
    content: '',
    url: '',
    orderIndex: 0,
  });
  const [submissionForm, setSubmissionForm] = useState({ content: '', fileUrl: '' });
  const [gradeForm, setGradeForm] = useState({ score: 20, feedback: '' });

  // Confirmation dialog
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const toast = useToast();
  const isTeacherOrAdmin = userRole === 'TEACHER' || userRole === 'SCHOOL_ADMIN' || userRole === 'SUPER_ADMIN' || userRole === 'VICE_PRINCIPAL';

  useEffect(() => {
    fetchWorkspaces();
    if (isTeacherOrAdmin) {
      fetchMetadata();
    }
  }, []);

  const fetchWorkspaces = async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/lms/workspaces');
      const items = Array.isArray(res) ? res : res?.items || [];
      setWorkspaces(items);
    } catch (err: any) {
      toast.error(err.message || 'خطا در دریافت لیست فضاهای آموزشی');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [clsRes, crsRes]: any = await Promise.all([
        api.get('/classes'),
        api.get('/classes/courses'),
      ]);
      setClasses(Array.isArray(clsRes) ? clsRes : clsRes?.items || []);
      setCourses(Array.isArray(crsRes) ? crsRes : crsRes?.items || []);
    } catch (e) {
      // Ignored for non-teachers
    }
  };

  const loadWorkspaceDetail = async (id: string) => {
    setLoading(true);
    try {
      const ws: any = await api.get(`/lms/workspaces/${id}`);
      setSelectedWorkspace(ws);
      // Auto expand modules
      const modExp: Record<string, boolean> = {};
      ws.modules?.forEach((m: any, idx: number) => {
        modExp[m.id] = idx === 0; // expand first module by default
      });
      setExpandedModules(modExp);

      // Load progress
      const targetStudentId = studentId || ws.class?.enrollments?.[0]?.studentId;
      if (targetStudentId) {
        try {
          const prog: any = await api.get(`/lms/workspaces/${id}/progress/${targetStudentId}`);
          setProgressStats(prog);
        } catch {
          // Progress fetch optional
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'خطا در بارگذاری فضای آموزشی');
    } finally {
      setLoading(false);
    }
  };

  const handleInitWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initForm.classId || !initForm.courseId) {
      toast.error('لطفاً کلاس و درس را انتخاب کنید');
      return;
    }
    try {
      const created: any = await api.post('/lms/workspaces/init', initForm);
      toast.success('فضای دوره آموزشی با موفقیت راه‌اندازی شد');
      setIsInitModalOpen(false);
      setInitForm({ classId: '', courseId: '', description: '', syllabus: '' });
      fetchWorkspaces();
      loadWorkspaceDetail(created.id);
    } catch (err: any) {
      toast.error(err.message || 'خطا در راه‌اندازی فضای دوره');
    }
  };

  // Module CRUD
  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkspace) return;
    try {
      if (editingModule) {
        await api.patch(`/lms/modules/${editingModule.id}`, moduleForm);
        toast.success('سرفصل با موفقیت به‌روزرسانی شد');
      } else {
        await api.post('/lms/modules', {
          workspaceId: selectedWorkspace.id,
          ...moduleForm,
        });
        toast.success('سرفصل جدید اضافه شد');
      }
      setIsModuleModalOpen(false);
      setEditingModule(null);
      loadWorkspaceDetail(selectedWorkspace.id);
    } catch (err: any) {
      toast.error(err.message || 'خطا در ذخیره سرفصل');
    }
  };

  const handleDeleteModule = (moduleId: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف سرفصل آموزشی',
      message: 'آیا از حذف این سرفصل و تمام جلسات و محتوای زیرمجموعه آن اطمینان دارید؟',
      onConfirm: async () => {
        try {
          await api.delete(`/lms/modules/${moduleId}`);
          toast.success('سرفصل با موفقیت حذف شد');
          loadWorkspaceDetail(selectedWorkspace.id);
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف سرفصل');
        }
      },
    });
  };

  // Lesson CRUD
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModuleId) return;
    try {
      if (editingLesson) {
        await api.patch(`/lms/lessons/${editingLesson.id}`, lessonForm);
        toast.success('جلسه آموزشی به‌روزرسانی شد');
      } else {
        await api.post('/lms/lessons', {
          moduleId: activeModuleId,
          ...lessonForm,
        });
        toast.success('جلسه آموزشی جدید اضافه شد');
      }
      setIsLessonModalOpen(false);
      setEditingLesson(null);
      loadWorkspaceDetail(selectedWorkspace.id);
    } catch (err: any) {
      toast.error(err.message || 'خطا در ذخیره جلسه');
    }
  };

  const handleDeleteLesson = (lessonId: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف جلسه آموزشی',
      message: 'آیا از حذف این جلسه و محتواهای آن اطمینان دارید؟',
      onConfirm: async () => {
        try {
          await api.delete(`/lms/lessons/${lessonId}`);
          toast.success('جلسه آموزشی با موفقیت حذف شد');
          loadWorkspaceDetail(selectedWorkspace.id);
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف جلسه');
        }
      },
    });
  };

  // Material CRUD
  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLessonId) return;
    try {
      if (editingMaterial) {
        await api.patch(`/lms/materials/${editingMaterial.id}`, materialForm);
        toast.success('محتوای آموزشی به‌روزرسانی شد');
      } else {
        await api.post('/lms/materials', {
          lessonId: activeLessonId,
          ...materialForm,
        });
        toast.success('محتوای آموزشی با موفقیت اضافه شد');
      }
      setIsMaterialModalOpen(false);
      setEditingMaterial(null);
      loadWorkspaceDetail(selectedWorkspace.id);
    } catch (err: any) {
      toast.error(err.message || 'خطا در ذخیره محتوا');
    }
  };

  const handleDeleteMaterial = (materialId: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف محتوای آموزشی',
      message: 'آیا از حذف این محتوای آموزشی اطمینان دارید؟',
      onConfirm: async () => {
        try {
          await api.delete(`/lms/materials/${materialId}`);
          toast.success('محتوای آموزشی با موفقیت حذف شد');
          loadWorkspaceDetail(selectedWorkspace.id);
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف محتوا');
        }
      },
    });
  };

  // Student Submit Assignment
  const handleSubmitAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    try {
      await api.post(`/assignments/${selectedAssignment.id}/submissions`, submissionForm);
      toast.success('پاسخ تکلیف با موفقیت ارسال شد');
      setIsSubmitModalOpen(false);
      setSubmissionForm({ content: '', fileUrl: '' });
      loadWorkspaceDetail(selectedWorkspace.id);
    } catch (err: any) {
      toast.error(err.message || 'خطا در ارسال پاسخ تکلیف');
    }
  };

  // Teacher Grade Submission
  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;
    try {
      await api.patch(`/assignments/submissions/${selectedSubmission.id}/grade`, {
        score: Number(gradeForm.score),
        feedback: gradeForm.feedback,
        teacherComment: gradeForm.feedback,
      });
      toast.success('نمره و بازخورد با موفقیت ثبت شد');
      setIsGradeModalOpen(false);
      loadWorkspaceDetail(selectedWorkspace.id);
    } catch (err: any) {
      toast.error(err.message || 'خطا در ثبت نمره');
    }
  };

  // -------------------------------------------------------------
  // Render Workspace List
  // -------------------------------------------------------------
  if (!selectedWorkspace) {
    return (
      <div className="space-y-6">
        {/* Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-brand-50 text-brand-600 rounded-xl">
                <BookOpen className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">
                {isTeacherOrAdmin ? 'فضای دوره‌های آموزشی (LMS)' : 'دوره‌های یادگیری من'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              مدیریت و مشاهده دوره‌های آموزشی برخط، سرفصل‌ها، فایل‌ها و تکالیف دروس
            </p>
          </div>

          {isTeacherOrAdmin && (
            <Button
              onClick={() => setIsInitModalOpen(true)}
              className="flex items-center gap-2 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>راه‌اندازی فضای دوره جدید</span>
            </Button>
          )}
        </div>

        {/* Workspaces Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-5 rounded-2xl border border-slate-200 bg-white animate-pulse space-y-4">
                <div className="h-4 bg-slate-200 rounded w-2/3"></div>
                <div className="h-3 bg-slate-100 rounded w-1/2"></div>
                <div className="h-8 bg-slate-100 rounded"></div>
              </div>
            ))}
          </div>
        ) : workspaces.length === 0 ? (
          <EmptyState
            title="هیچ فضای آموزشی فعالی یافت نشد"
            description={
              isTeacherOrAdmin
                ? 'شما هنوز برای کلاس‌ها و دروس تخصیص‌یافته فضای دوره‌ای راه‌اندازی نکرده‌اید.'
                : 'در حال حاضر هیچ دوره فعالی برای کلاس شما منتشر نشده است.'
            }
            icon={<BookOpen className="w-8 h-8 text-slate-400" />}
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {workspaces.map((ws) => (
              <div
                key={ws.id}
                className="flex flex-col justify-between p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:shadow-md hover:border-brand-300 transition group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-brand-50 text-brand-700 border border-brand-200/60">
                      {ws.course?.name || 'درس تخصصی'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ws.isPublished
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {ws.isPublished ? 'منتشر شده' : 'پیش‌نویس'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-800 text-base group-hover:text-brand-600 transition">
                      {ws.title || ws.course?.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {ws.description || 'بدون توضیحات'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                    <div>کلاس: {ws.class?.name}</div>
                    <div>
                      مدرس: {ws.teacher?.user?.firstName} {ws.teacher?.user?.lastName}
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      {ws._count?.modules || 0} فصل
                    </span>
                    <span className="flex items-center gap-1">
                      <FileCheck className="w-3.5 h-3.5 text-slate-400" />
                      {ws._count?.assignments || 0} تکلیف
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loadWorkspaceDetail(ws.id)}
                    className="flex items-center gap-1 text-xs"
                  >
                    <span>ورود به دوره</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal: Init Workspace */}
        <Modal
          isOpen={isInitModalOpen}
          onClose={() => setIsInitModalOpen(false)}
          title="راه‌اندازی فضای دوره آموزشی (LMS)"
        >
          <form onSubmit={handleInitWorkspace} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">کلاس مخاطب</label>
              <select
                required
                value={initForm.classId}
                onChange={(e) => setInitForm({ ...initForm, classId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="">انتخاب کلاس...</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">درس مربوطه</label>
              <select
                required
                value={initForm.courseId}
                onChange={(e) => setInitForm({ ...initForm, courseId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="">انتخاب درس...</option>
                {courses.map((cr) => (
                  <option key={cr.id} value={cr.id}>
                    {cr.name} ({cr.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">شرح و معرفی دوره</label>
              <textarea
                rows={3}
                value={initForm.description}
                onChange={(e) => setInitForm({ ...initForm, description: e.target.value })}
                placeholder="توضیحات کلی درباره اهداف آموزشی دوره..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">طرح درس و سرفصل کلان (Syllabus)</label>
              <textarea
                rows={3}
                value={initForm.syllabus}
                onChange={(e) => setInitForm({ ...initForm, syllabus: e.target.value })}
                placeholder="سرفصل‌های کلی دوره و تقویم پیشنهادی تدریس..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <Button type="submit" className="w-full py-2.5">
              ایجاد و فعال‌سازی دوره آموزشی
            </Button>
          </form>
        </Modal>
      </div>
    );
  }

  // -------------------------------------------------------------
  // Render Workspace Detail / Player
  // -------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <div>
          <button
            onClick={() => setSelectedWorkspace(null)}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
            <span>بازگشت به فهرست دوره‌ها</span>
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-slate-800">
              {selectedWorkspace.title || selectedWorkspace.course?.name}
            </h1>
            <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
              کلاس: {selectedWorkspace.class?.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">{selectedWorkspace.description}</p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('content')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'content'
                ? 'bg-white text-brand-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            سرفصل‌ها و محتوا
          </button>
          <button
            onClick={() => setActiveTab('assignments')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'assignments'
                ? 'bg-white text-brand-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            تکالیف و تمرین‌ها
          </button>
          <button
            onClick={() => setActiveTab('progress')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'progress'
                ? 'bg-white text-brand-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            پیشرفت یادگیری
          </button>
        </div>
      </div>

      {/* TAB 1: Content (Modules & Lessons) */}
      {activeTab === 'content' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-700">فصل‌ها و جلسات آموزشی</h3>
            {isTeacherOrAdmin && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingModule(null);
                  setModuleForm({ title: '', description: '', orderIndex: 0, isPublished: true });
                  setIsModuleModalOpen(true);
                }}
                className="flex items-center gap-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن فصل جدید</span>
              </Button>
            )}
          </div>

          {selectedWorkspace.modules?.length === 0 ? (
            <EmptyState
              title="هنوز فصلی برای این دوره تعریف نشده است"
              description={
                isTeacherOrAdmin
                  ? 'جهت بارگذاری محتوا ابتدا فصل یا پودمان جدید اضافه کنید.'
                  : 'محتوای آموزشی به زودی توسط دبیر اضافه خواهد شد.'
              }
              icon={<Layers className="w-8 h-8 text-slate-400" />}
            />
          ) : (
            selectedWorkspace.modules?.map((mod: any, mIdx: number) => {
              const isExpanded = !!expandedModules[mod.id];
              return (
                <div
                  key={mod.id}
                  className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs transition"
                >
                  {/* Module Header */}
                  <div className="p-4 bg-slate-50/80 flex items-center justify-between border-b border-slate-200/60">
                    <div
                      className="flex items-center gap-3 cursor-pointer flex-1"
                      onClick={() =>
                        setExpandedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                      }
                    >
                      <div className="w-7 h-7 rounded-lg bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                        {mIdx + 1}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{mod.title}</h4>
                        {mod.description && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{mod.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isTeacherOrAdmin && (
                        <>
                          <button
                            onClick={() => {
                              setActiveModuleId(mod.id);
                              setEditingLesson(null);
                              setLessonForm({ title: '', content: '', orderIndex: 0, isPublished: true });
                              setIsLessonModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-white rounded-lg transition"
                            title="افزودن جلسه به این فصل"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingModule(mod);
                              setModuleForm({
                                title: mod.title,
                                description: mod.description || '',
                                orderIndex: mod.orderIndex || 0,
                                isPublished: mod.isPublished,
                              });
                              setIsModuleModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-white rounded-lg transition"
                            title="ویرایش فصل"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteModule(mod.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition"
                            title="حذف فصل"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() =>
                          setExpandedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                        }
                        className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Lessons List Accordion Body */}
                  {isExpanded && (
                    <div className="p-4 space-y-4">
                      {mod.lessons?.length === 0 ? (
                        <div className="text-center py-6 text-xs text-slate-400">
                          هنوز جلسه‌ای برای این فصل ثبت نشده است.
                        </div>
                      ) : (
                        mod.lessons?.map((les: any, lIdx: number) => {
                          const isLesExpanded = expandedLessons[les.id] !== false; // default true
                          return (
                            <div
                              key={les.id}
                              className="rounded-xl border border-slate-200/70 bg-white p-4 space-y-3"
                            >
                              <div className="flex items-center justify-between">
                                <div
                                  className="flex items-center gap-2 cursor-pointer flex-1"
                                  onClick={() =>
                                    setExpandedLessons((prev) => ({
                                      ...prev,
                                      [les.id]: !isLesExpanded,
                                    }))
                                  }
                                >
                                  <span className="text-xs font-bold text-slate-700">
                                    جلسه {lIdx + 1}: {les.title}
                                  </span>
                                  {!les.isPublished && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                      پیش‌نویس
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  {isTeacherOrAdmin && (
                                    <>
                                      <button
                                        onClick={() => {
                                          setActiveLessonId(les.id);
                                          setEditingMaterial(null);
                                          setMaterialForm({
                                            title: '',
                                            type: 'TEXT',
                                            content: '',
                                            url: '',
                                            orderIndex: 0,
                                          });
                                          setIsMaterialModalOpen(true);
                                        }}
                                        className="px-2 py-1 rounded bg-brand-50 text-brand-700 hover:bg-brand-100 text-[11px] font-medium flex items-center gap-1"
                                      >
                                        <Plus className="w-3 h-3" />
                                        <span>محتوا</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          setActiveModuleId(mod.id);
                                          setEditingLesson(les);
                                          setLessonForm({
                                            title: les.title,
                                            content: les.content || '',
                                            orderIndex: les.orderIndex || 0,
                                            isPublished: les.isPublished,
                                          });
                                          setIsLessonModalOpen(true);
                                        }}
                                        className="p-1 text-slate-400 hover:text-brand-600 rounded"
                                        title="ویرایش جلسه"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteLesson(les.id)}
                                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                        title="حذف جلسه"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Lesson Content & Materials */}
                              {isLesExpanded && (
                                <div className="space-y-3 pt-2 border-t border-slate-100">
                                  {les.content && (
                                    <div className="p-3 rounded-lg bg-slate-50 text-xs text-slate-700 leading-relaxed">
                                      {les.content}
                                    </div>
                                  )}

                                  {/* Materials Strip */}
                                  {les.materials && les.materials.length > 0 && (
                                    <div className="space-y-2">
                                      <div className="text-[11px] font-bold text-slate-500">
                                        پیوست‌ها و منابع آموزشی:
                                      </div>
                                      <div className="grid sm:grid-cols-2 gap-2">
                                        {les.materials.map((mat: any) => (
                                          <div
                                            key={mat.id}
                                            className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"
                                          >
                                            <div className="flex items-center gap-2">
                                              {mat.type === 'FILE' && (
                                                <Download className="w-4 h-4 text-emerald-600" />
                                              )}
                                              {mat.type === 'LINK' && (
                                                <ExternalLink className="w-4 h-4 text-blue-600" />
                                              )}
                                              {mat.type === 'VIDEO' && (
                                                <Video className="w-4 h-4 text-purple-600" />
                                              )}
                                              {mat.type === 'TEXT' && (
                                                <FileText className="w-4 h-4 text-amber-600" />
                                              )}
                                              <span className="font-medium text-slate-800 line-clamp-1">
                                                {mat.title}
                                              </span>
                                            </div>

                                            <div className="flex items-center gap-2">
                                              {mat.url && (
                                                <a
                                                  href={mat.url}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="p-1 text-slate-400 hover:text-brand-600"
                                                >
                                                  <ExternalLink className="w-3.5 h-3.5" />
                                                </a>
                                              )}
                                              {isTeacherOrAdmin && (
                                                <button
                                                  onClick={() => handleDeleteMaterial(mat.id)}
                                                  className="p-1 text-slate-400 hover:text-rose-600"
                                                  title="حذف محتوا"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Assignments & Submissions */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-700">تکالیف متصل به این دوره</h3>
          </div>

          {selectedWorkspace.assignments?.length === 0 ? (
            <EmptyState
              title="هیچ تکلیفی برای این دوره ثبت نشده است"
              description="تکالیف ثبت شده در این دوره به صورت خودکار در این بخش نمایش داده می‌شوند."
              icon={<FileCheck className="w-8 h-8 text-slate-400" />}
            />
          ) : (
            <div className="space-y-3">
              {selectedWorkspace.assignments?.map((ass: any) => {
                const sub = ass.submissions?.[0];
                return (
                  <div
                    key={ass.id}
                    className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-slate-800 text-base">{ass.title}</h4>
                        <p className="text-xs text-slate-600 mt-1">{ass.description}</p>
                      </div>
                      <div className="text-right sm:text-left text-xs text-slate-400">
                        <div>مهلت تحویل: {formatDate(ass.dueDate)}</div>
                      </div>
                    </div>

                    {/* Submissions Section */}
                    <div className="pt-3 border-t border-slate-100">
                      {userRole === 'STUDENT' ? (
                        sub ? (
                          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                                <CheckCircle className="w-4 h-4 text-emerald-600" />
                                پاسخ شما ارسال شده است
                              </span>
                              {sub.score !== null && sub.score !== undefined && (
                                <span className="font-bold text-brand-700 bg-white px-2 py-0.5 rounded border border-brand-200">
                                  نمره: {sub.score} از ۲۰
                                </span>
                              )}
                            </div>
                            <p className="text-slate-700">{sub.content}</p>
                            {(sub.feedback || sub.teacherComment) && (
                              <div className="pt-2 border-t border-emerald-200/60 text-slate-800 font-medium">
                                <span className="text-emerald-700 font-bold">بازخورد معلم: </span>
                                {sub.feedback || sub.teacherComment}
                              </div>
                            )}
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedAssignment(ass);
                              setIsSubmitModalOpen(true);
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>ارسال پاسخ این تکلیف</span>
                          </Button>
                        )
                      ) : (
                        // Teacher or Parent View
                        <div className="space-y-2">
                          <div className="text-xs font-bold text-slate-600">
                            پاسخ‌های ثبت‌شده ({ass.submissions?.length || 0}):
                          </div>
                          {ass.submissions?.map((s: any) => (
                            <div
                              key={s.id}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-bold text-slate-800">
                                  {s.student?.user?.firstName} {s.student?.user?.lastName}
                                </span>
                                <p className="text-slate-600 mt-0.5 line-clamp-1">{s.content}</p>
                              </div>
                              <div className="flex items-center gap-3">
                                {s.score !== null && s.score !== undefined ? (
                                  <span className="font-bold text-emerald-700">
                                    نمره: {s.score}
                                  </span>
                                ) : (
                                  <span className="text-amber-600 font-medium">در انتظار تصحیح</span>
                                )}
                                {isTeacherOrAdmin && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedSubmission(s);
                                      setGradeForm({
                                        score: s.score || 20,
                                        feedback: s.feedback || s.teacherComment || '',
                                      });
                                      setIsGradeModalOpen(true);
                                    }}
                                  >
                                    ثبت نمره
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Progress & 360 Analytics */}
      {activeTab === 'progress' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-6">
            <h3 className="font-bold text-slate-800 text-base">شاخص‌های پیشرفت و فعالیت در دوره</h3>

            {progressStats ? (
              <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-xs text-slate-500 font-medium">کل جلسات آموزشی</div>
                  <div className="text-2xl font-bold text-slate-800">{progressStats.totalLessons}</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-xs text-slate-500 font-medium">محتواها و پیوست‌ها</div>
                  <div className="text-2xl font-bold text-slate-800">{progressStats.totalMaterials}</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-xs text-slate-500 font-medium">تکالیف تحویل‌شده</div>
                  <div className="text-2xl font-bold text-emerald-600">
                    {progressStats.submittedCount} از {progressStats.totalAssignments}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-xs text-slate-500 font-medium">میانگین نمرات تکالیف</div>
                  <div className="text-2xl font-bold text-brand-600">
                    {progressStats.averageScore !== null ? `${progressStats.averageScore} / ۲۰` : 'ثبت نشده'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 py-6 text-center">
                در حال حاضر آماری برای نمایش ثبت نشده است.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Module */}
      <Modal
        isOpen={isModuleModalOpen}
        onClose={() => setIsModuleModalOpen(false)}
        title={editingModule ? 'ویرایش سرفصل آموزشی' : 'افزودن سرفصل جدید'}
      >
        <form onSubmit={handleSaveModule} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان فصل</label>
            <input
              type="text"
              required
              value={moduleForm.title}
              onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">توضیحات فصل</label>
            <textarea
              rows={2}
              value={moduleForm.description}
              onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="modulePub"
              checked={moduleForm.isPublished}
              onChange={(e) => setModuleForm({ ...moduleForm, isPublished: e.target.checked })}
              className="rounded"
            />
            <label htmlFor="modulePub" className="text-xs font-bold text-slate-700">
              انتشار عمومی برای دانش‌آموزان
            </label>
          </div>
          <Button type="submit" className="w-full py-2.5">
            ذخیره فصل
          </Button>
        </form>
      </Modal>

      {/* Modal: Add/Edit Lesson */}
      <Modal
        isOpen={isLessonModalOpen}
        onClose={() => setIsLessonModalOpen(false)}
        title={editingLesson ? 'ویرایش جلسه آموزشی' : 'افزودن جلسه جدید'}
      >
        <form onSubmit={handleSaveLesson} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان جلسه</label>
            <input
              type="text"
              required
              value={lessonForm.title}
              onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">متن و محتوای درس</label>
            <textarea
              rows={4}
              value={lessonForm.content}
              onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="lessonPub"
              checked={lessonForm.isPublished}
              onChange={(e) => setLessonForm({ ...lessonForm, isPublished: e.target.checked })}
              className="rounded"
            />
            <label htmlFor="lessonPub" className="text-xs font-bold text-slate-700">
              انتشار عمومی برای دانش‌آموزان
            </label>
          </div>
          <Button type="submit" className="w-full py-2.5">
            ذخیره جلسه
          </Button>
        </form>
      </Modal>

      {/* Modal: Add/Edit Material */}
      <Modal
        isOpen={isMaterialModalOpen}
        onClose={() => setIsMaterialModalOpen(false)}
        title={editingMaterial ? 'ویرایش محتوای آموزشی' : 'افزودن محتوا/پیوست جدید'}
      >
        <form onSubmit={handleSaveMaterial} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان محتوا</label>
            <input
              type="text"
              required
              value={materialForm.title}
              onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">نوع محتوا</label>
            <select
              value={materialForm.type}
              onChange={(e) => setMaterialForm({ ...materialForm, type: e.target.value as any })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="TEXT">متن توضیحی / یادداشت</option>
              <option value="FILE">فایل ضمیمه</option>
              <option value="LINK">پیوند خارجی (Link)</option>
              <option value="VIDEO">ویدیو آموزشی</option>
            </select>
          </div>
          {materialForm.type === 'TEXT' ? (
            <div>
              <label className="block font-bold text-slate-700 mb-1">متن محتوا</label>
              <textarea
                rows={3}
                value={materialForm.content}
                onChange={(e) => setMaterialForm({ ...materialForm, content: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          ) : (
            <div>
              <label className="block font-bold text-slate-700 mb-1">آدرس اینترنتی / لینک دانلود</label>
              <input
                type="url"
                required
                value={materialForm.url}
                onChange={(e) => setMaterialForm({ ...materialForm, url: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl dir-ltr text-left"
              />
            </div>
          )}
          <Button type="submit" className="w-full py-2.5">
            ذخیره پیوست
          </Button>
        </form>
      </Modal>

      {/* Modal: Student Submit Assignment */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="ارسال پاسخ تکلیف"
      >
        <form onSubmit={handleSubmitAssignment} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">متن پاسخ و توضیحات شما</label>
            <textarea
              rows={4}
              required
              value={submissionForm.content}
              onChange={(e) => setSubmissionForm({ ...submissionForm, content: e.target.value })}
              placeholder="توضیحات پاسخ یا راهکار خود را بنویسید..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">لینک فایل ضمیمه (اختیاری)</label>
            <input
              type="url"
              value={submissionForm.fileUrl}
              onChange={(e) => setSubmissionForm({ ...submissionForm, fileUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl dir-ltr text-left"
            />
          </div>
          <Button type="submit" className="w-full py-2.5">
            ارسال قطعی پاسخ
          </Button>
        </form>
      </Modal>

      {/* Modal: Teacher Grade Submission */}
      <Modal
        isOpen={isGradeModalOpen}
        onClose={() => setIsGradeModalOpen(false)}
        title="ثبت نمره و بازخورد تکلیف"
      >
        <form onSubmit={handleGradeSubmission} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">نمره از ۲۰</label>
            <input
              type="number"
              step="0.25"
              min="0"
              max="20"
              required
              value={gradeForm.score}
              onChange={(e) => setGradeForm({ ...gradeForm, score: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">بازخورد و راهنمایی معلم</label>
            <textarea
              rows={3}
              value={gradeForm.feedback}
              onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
              placeholder="نکات قوت، راهنمایی اصلاحی و بازخورد سازنده..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <Button type="submit" className="w-full py-2.5">
            ثبت نمره و بازخورد
          </Button>
        </form>
      </Modal>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        variant="destructive"
        confirmText="بله، اطمینان دارم"
        cancelText="انصراف"
        onConfirm={() => {
          confirmConfig.onConfirm();
          setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
