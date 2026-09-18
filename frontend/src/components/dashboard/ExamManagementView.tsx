'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Exam, Class, Course, Question, ExamAttempt } from '../../types';
import { Modal } from '../ui/Modal';
import { MathRenderer } from '../ui/MathRenderer';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { DashboardSkeleton, TableSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import {
  FileCheck,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  BookOpen,
  Award,
  Trash2,
  Eye,
  Send,
  CheckSquare,
  UploadCloud,
  Image as ImageIcon,
  X,
  Edit2,
  Ban,
} from 'lucide-react';
import { formatDate } from '../../lib/utils';
import { FilterBar, FilterChip } from '../ui/FilterBar';
import { Pagination } from '../ui/Pagination';
import { DetailDrawer, DetailItem } from '../ui/DetailDrawer';

interface ExamManagementViewProps {
  userRole: string;
}

export function ExamManagementView({ userRole }: ExamManagementViewProps) {
  const [exams, setExams] = useState<Exam[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // Exams Filter, Search, Pagination & Detail Drawer
  const [examSearch, setExamSearch] = useState('');
  const [examStatusFilter, setExamStatusFilter] = useState('ALL');
  const [examCourseFilter, setExamCourseFilter] = useState('ALL');
  const [examClassFilter, setExamClassFilter] = useState('ALL');
  const [examPage, setExamPage] = useState(1);
  const [examLimit, setExamLimit] = useState(10);
  const [selectedExamDetail, setSelectedExamDetail] = useState<Exam | null>(null);
  const [isExamDrawerOpen, setIsExamDrawerOpen] = useState(false);

  // Questions Filter, Search, Pagination & Detail Drawer
  const [questionSearch, setQuestionSearch] = useState('');
  const [questionDifficultyFilter, setQuestionDifficultyFilter] = useState('ALL');
  const [questionTypeFilter, setQuestionTypeFilter] = useState('ALL');
  const [questionCourseFilter, setQuestionCourseFilter] = useState('ALL');
  const [questionPage, setQuestionPage] = useState(1);
  const [questionLimit, setQuestionLimit] = useState(5);
  const [selectedQuestionDetail, setSelectedQuestionDetail] = useState<Question | null>(null);
  const [isQuestionDrawerOpen, setIsQuestionDrawerOpen] = useState(false);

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

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditExamModalOpen, setIsEditExamModalOpen] = useState(false);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [isEditQuestionModalOpen, setIsEditQuestionModalOpen] = useState(false);
  const [isAddQuestionModalOpen, setIsAddQuestionModalOpen] = useState(false);
  const [isGradingModalOpen, setIsGradingModalOpen] = useState(false);
  const [isResultsModalOpen, setIsResultsModalOpen] = useState(false);

  const [editExam, setEditExam] = useState({
    id: '',
    title: '',
    description: '',
    classId: '',
    courseId: '',
    durationMinutes: 60,
    totalScore: 20,
    passingScore: 10,
    startAt: '',
    endAt: '',
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsImmediately: false,
    status: '',
  });

  const [editQuestion, setEditQuestion] = useState({
    id: '',
    title: '',
    content: '',
    explanation: '',
    difficulty: 'MEDIUM' as any,
    defaultScore: 2,
  });

  // Selected entities
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [submissions, setSubmissions] = useState<ExamAttempt[]>([]);
  const [selectedAttempt, setSelectedAttempt] = useState<ExamAttempt | null>(null);
  const [examResultsData, setExamResultsData] = useState<any>(null);

  // Forms
  const [newExam, setNewExam] = useState({
    title: '',
    description: '',
    classId: '',
    courseId: '',
    durationMinutes: 60,
    totalScore: 20,
    passingScore: 10,
    startAt: '',
    endAt: '',
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsImmediately: false,
  });

  const [newQuestion, setNewQuestion] = useState({
    title: '',
    content: '',
    type: 'MULTIPLE_CHOICE' as any,
    difficulty: 'MEDIUM' as any,
    defaultScore: 2,
    courseId: '',
    explanation: '',
    options: [
      { text: '', isCorrect: true, mediaId: '', mediaUrl: '' },
      { text: '', isCorrect: false, mediaId: '', mediaUrl: '' },
      { text: '', isCorrect: false, mediaId: '', mediaUrl: '' },
      { text: '', isCorrect: false, mediaId: '', mediaUrl: '' },
    ],
  });

  const [questionMedia, setQuestionMedia] = useState<
    Array<{ id: string; url: string; originalName: string; purpose: string }>
  >([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [gradingFeedbackMedia, setGradingFeedbackMedia] = useState<
    Record<string, Array<{ id: string; url: string }>>
  >({});

  const [selectedBankQuestionId, setSelectedBankQuestionId] = useState('');
  const [questionScore, setQuestionScore] = useState(2);

  // Grading form
  const [gradingScores, setGradingScores] = useState<Record<string, { score: number; feedback: string }>>({});
  const [teacherNotes, setTeacherNotes] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  const handleUploadQuestionImage = async (
    file: File,
    purpose: 'QUESTION_BODY' | 'QUESTION_EXPLANATION',
  ) => {
    setIsUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('purpose', purpose);
      const res = await api.upload<any>('/media/upload', formData);
      setQuestionMedia((prev) => [
        ...prev,
        {
          id: res.media.id,
          url: res.media.url,
          originalName: res.media.originalName,
          purpose,
        },
      ]);
    } catch (err: any) {
      toast.error(err.message || 'خطا در بارگذاری تصویر');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleUploadOptionImage = async (optIdx: number, file: File) => {
    setIsUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('purpose', 'OPTION');
      const res = await api.upload<any>('/media/upload', formData);
      const updated = [...newQuestion.options];
      updated[optIdx] = {
        ...updated[optIdx],
        mediaId: res.media.id,
        mediaUrl: res.media.url,
      };
      setNewQuestion({ ...newQuestion, options: updated });
    } catch (err: any) {
      toast.error(err.message || 'خطا در بارگذاری تصویر گزینه');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleUploadFeedbackImage = async (answerId: string, file: File) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('purpose', 'TEACHER_FEEDBACK');
      formData.append('studentAnswerId', answerId);
      const res = await api.upload<any>('/media/upload', formData);
      setGradingFeedbackMedia((prev) => ({
        ...prev,
        [answerId]: [...(prev[answerId] || []), { id: res.media.id, url: res.media.url }],
      }));
    } catch (err: any) {
      toast.error(err.message || 'خطا در بارگذاری تصویر بازخورد');
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [examsData, classesData, coursesData, questionsData] = await Promise.all([
        api.get<Exam[]>('/exams'),
        api.get<Class[]>('/classes'),
        api.get<Course[]>('/classes/courses'),
        api.get<Question[]>('/exams/questions'),
      ]);
      setExams(examsData);
      setClasses(classesData);
      setCourses(coursesData);
      setQuestions(questionsData);

      if (classesData.length > 0 && !newExam.classId) {
        setNewExam((prev) => ({ ...prev, classId: classesData[0].id }));
      }
      if (coursesData.length > 0 && !newExam.courseId) {
        setNewExam((prev) => ({ ...prev, courseId: coursesData[0].id }));
      }
      if (coursesData.length > 0 && !newQuestion.courseId) {
        setNewQuestion((prev) => ({ ...prev, courseId: coursesData[0].id }));
      }
    } catch (err) {
      console.error('Error fetching exam data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/exams', {
        ...newExam,
        durationMinutes: Number(newExam.durationMinutes),
        totalScore: Number(newExam.totalScore),
        passingScore: Number(newExam.passingScore),
      });
      setIsCreateModalOpen(false);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در تعریف آزمون');
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const payload: any = {
        title: newQuestion.title,
        content: newQuestion.content,
        type: newQuestion.type,
        difficulty: newQuestion.difficulty,
        defaultScore: Number(newQuestion.defaultScore),
        courseId: newQuestion.courseId || undefined,
        explanation: newQuestion.explanation || undefined,
        media: questionMedia.map((m, idx) => ({
          mediaId: m.id,
          purpose: m.purpose,
          order: idx,
        })),
      };

      if (['MULTIPLE_CHOICE', 'MULTIPLE_SELECT', 'TRUE_FALSE'].includes(newQuestion.type)) {
        payload.options = newQuestion.options
          .filter((o) => o.text.trim().length > 0)
          .map((o, idx) => ({
            text: o.text,
            isCorrect: o.isCorrect,
            orderIndex: idx,
            mediaId: o.mediaId || undefined,
          }));
      }

      await api.post('/exams/questions', payload);
      setIsBankModalOpen(false);
      setQuestionMedia([]);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت سوال');
    }
  };

  const handleAddQuestionToExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;
    try {
      await api.post(`/exams/${selectedExam.id}/questions`, {
        questions: [
          {
            questionId: selectedBankQuestionId,
            score: Number(questionScore),
          },
        ],
      });
      setIsAddQuestionModalOpen(false);
      toast.success('سوال با موفقیت به آزمون اضافه گردید');
      const updatedExam = await api.get<Exam>(`/exams/${selectedExam.id}`);
      setSelectedExam(updatedExam);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در افزودن سوال');
    }
  };

  const handlePublishExam = (examId: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'انتشار آزمون',
      message: 'آیا از انتشار و فعال‌سازی این آزمون برای کلیه دانش‌آموزان کلاس اطمینان دارید؟',
      variant: 'primary',
      onConfirm: async () => {
        try {
          await api.patch(`/exams/${examId}/publish`, {});
          toast.success('آزمون با موفقیت منتشر و فعال گردید');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در انتشار آزمون');
        }
      },
    });
  };

  const handlePublishResults = (examId: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'انتشار رسمی کارنامه‌ها',
      message: 'آیا مایل به انتشار رسمی کارنامه‌ها برای دانش‌آموزان هستید؟',
      variant: 'primary',
      onConfirm: async () => {
        try {
          await api.patch(`/exams/${examId}/publish-results`, {});
          toast.success('کارنامه‌ها با موفقیت برای دانش‌آموزان منتشر شد');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در انتشار کارنامه');
        }
      },
    });
  };

  const handleOpenEditExam = (exam: Exam) => {
    setEditExam({
      id: exam.id,
      title: exam.title,
      description: exam.description || '',
      classId: exam.classId,
      courseId: exam.courseId,
      durationMinutes: exam.durationMinutes,
      totalScore: exam.totalScore,
      passingScore: exam.passingScore,
      startAt: exam.startAt ? new Date(exam.startAt).toISOString().slice(0, 16) : '',
      endAt: exam.endAt ? new Date(exam.endAt).toISOString().slice(0, 16) : '',
      shuffleQuestions: exam.shuffleQuestions,
      shuffleOptions: exam.shuffleOptions,
      showResultsImmediately: exam.showResultsImmediately,
      status: exam.status,
    });
    setFormError(null);
    setIsEditExamModalOpen(true);
  };

  const handleSaveEditExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/exams/${editExam.id}`, {
        title: editExam.title,
        description: editExam.description,
        durationMinutes: Number(editExam.durationMinutes),
        totalScore: Number(editExam.totalScore),
        passingScore: Number(editExam.passingScore),
        startAt: editExam.startAt ? new Date(editExam.startAt).toISOString() : undefined,
        endAt: editExam.endAt ? new Date(editExam.endAt).toISOString() : undefined,
        shuffleQuestions: editExam.shuffleQuestions,
        shuffleOptions: editExam.shuffleOptions,
        showResultsImmediately: editExam.showResultsImmediately,
      });
      setIsEditExamModalOpen(false);
      toast.success('آزمون با موفقیت به‌روزرسانی شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش آزمون');
    }
  };

  const handleCancelExam = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'لغو آزمون',
      message: 'آیا از لغو این آزمون اطمینان دارید؟ وضعیت آزمون به لغوشده (CANCELLED) تغییر خواهد کرد.',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.patch(`/exams/${id}/cancel`);
          toast.success('آزمون با موفقیت لغو شد');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در لغو آزمون');
        }
      },
    });
  };

  const handleDeleteExam = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف آزمون',
      message: 'آیا از حذف این آزمون اطمینان دارید؟ (در صورت وجود تلاش دانش‌آموز، حذف مسدود است)',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/exams/${id}`);
          toast.success('آزمون با موفقیت حذف گردید');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف آزمون');
        }
      },
    });
  };

  const handleOpenEditQuestion = (q: Question) => {
    setEditQuestion({
      id: q.id,
      title: q.title,
      content: q.content,
      explanation: q.explanation || '',
      difficulty: q.difficulty,
      defaultScore: q.defaultScore,
    });
    setFormError(null);
    setIsEditQuestionModalOpen(true);
  };

  const handleSaveEditQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/exams/questions/${editQuestion.id}`, {
        title: editQuestion.title,
        content: editQuestion.content,
        explanation: editQuestion.explanation,
        difficulty: editQuestion.difficulty,
        defaultScore: Number(editQuestion.defaultScore),
      });
      setIsEditQuestionModalOpen(false);
      toast.success('سوال با موفقیت ویرایش شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش سوال');
    }
  };

  const handleDeleteQuestion = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف سوال از بانک سوالات',
      message: 'آیا از حذف این سوال اطمینان دارید؟ (در صورت انتساب به آزمون، غیرفعال خواهد شد)',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/exams/questions/${id}`);
          toast.success('سوال با موفقیت حذف یا غیرفعال شد');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف سوال');
        }
      },
    });
  };

  const handleRemoveQuestionFromExam = (examQuestionId: string) => {
    if (!selectedExam) return;
    setConfirmConfig({
      isOpen: true,
      title: 'حذف سوال از آزمون',
      message: 'آیا از حذف این سوال از آزمون اطمینان دارید؟',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/exams/${selectedExam.id}/questions/${examQuestionId}`);
          toast.success('سوال از آزمون حذف شد');
          const updatedExam = await api.get<Exam>(`/exams/${selectedExam.id}`);
          setSelectedExam(updatedExam);
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف سوال از آزمون');
        }
      },
    });
  };

  const openGrading = async (exam: Exam) => {
    setSelectedExam(exam);
    try {
      const subs = await api.get<ExamAttempt[]>(`/exams/${exam.id}/grading`);
      setSubmissions(subs);
      setIsGradingModalOpen(true);
    } catch (err: any) {
      toast.error(err.message || 'خطا در دریافت لیست شرکت‌کنندگان');
    }
  };

  const openResults = async (exam: Exam) => {
    setSelectedExam(exam);
    try {
      const res = await api.get<any>(`/exams/${exam.id}/results`);
      setExamResultsData(res);
      setIsResultsModalOpen(true);
    } catch (err: any) {
      toast.error(err.message || 'خطا در دریافت کارنامه آزمون');
    }
  };

  const handleGradeAttempt = async (attemptId: string) => {
    if (!selectedAttempt) return;
    try {
      const grades = Object.entries(gradingScores).map(([studentAnswerId, data]) => ({
        studentAnswerId,
        score: Number(data.score),
        teacherFeedback: data.feedback,
        feedbackMediaIds: gradingFeedbackMedia[studentAnswerId]?.map((m) => m.id) || [],
      }));

      await api.post(`/exams/attempts/${attemptId}/grade`, {
        grades,
        teacherNotes,
      });

      toast.success('نمرات تشریحی و کارنامه با موفقیت ثبت گردید.');
      setSelectedAttempt(null);
      if (selectedExam) {
        const subs = await api.get<ExamAttempt[]>(`/exams/${selectedExam.id}/grading`);
        setSubmissions(subs);
      }
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ثبت نمرات');
    }
  };

  const translateExamStatus = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return { label: 'پیش‌نویس', bg: 'bg-slate-100 text-slate-700' };
      case 'SCHEDULED':
        return { label: 'برنامه‌ریزی‌شده', bg: 'bg-blue-100 text-blue-800' };
      case 'ACTIVE':
        return { label: 'در حال برگزاری', bg: 'bg-emerald-100 text-emerald-800' };
      case 'COMPLETED':
        return { label: 'پایان‌یافته', bg: 'bg-purple-100 text-purple-800' };
      case 'CANCELLED':
        return { label: 'لغوشده', bg: 'bg-rose-100 text-rose-800' };
      default:
        return { label: status, bg: 'bg-slate-100 text-slate-700' };
    }
  };

  // Filter and paginate Exams
  const filteredExams = exams.filter((exam) => {
    const matchesStatus = examStatusFilter === 'ALL' || exam.status === examStatusFilter;
    const matchesCourse = examCourseFilter === 'ALL' || exam.courseId === examCourseFilter;
    const matchesClass = examClassFilter === 'ALL' || exam.classId === examClassFilter;
    const q = examSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      exam.title.toLowerCase().includes(q) ||
      (exam.description && exam.description.toLowerCase().includes(q)) ||
      (exam.course?.name && exam.course.name.toLowerCase().includes(q)) ||
      (exam.class?.name && exam.class.name.toLowerCase().includes(q));

    return matchesStatus && matchesCourse && matchesClass && matchesSearch;
  });

  const examTotalPages = Math.max(1, Math.ceil(filteredExams.length / examLimit));
  const paginatedExams = filteredExams.slice((examPage - 1) * examLimit, examPage * examLimit);

  const examChips: FilterChip[] = [
    {
      key: 'status',
      label: 'وضعیت',
      value: examStatusFilter,
      displayValue: examStatusFilter !== 'ALL' ? translateExamStatus(examStatusFilter).label : '',
    },
    {
      key: 'course',
      label: 'درس',
      value: examCourseFilter,
      displayValue:
        examCourseFilter !== 'ALL' ? courses.find((c) => c.id === examCourseFilter)?.name || '' : '',
    },
    {
      key: 'class',
      label: 'کلاس',
      value: examClassFilter,
      displayValue:
        examClassFilter !== 'ALL' ? classes.find((c) => c.id === examClassFilter)?.name || '' : '',
    },
  ];

  // Filter and paginate Questions
  const filteredQuestions = questions.filter((q) => {
    const matchesDifficulty =
      questionDifficultyFilter === 'ALL' || q.difficulty === questionDifficultyFilter;
    const matchesType = questionTypeFilter === 'ALL' || q.type === questionTypeFilter;
    const matchesCourse = questionCourseFilter === 'ALL' || q.courseId === questionCourseFilter;
    const query = questionSearch.toLowerCase().trim();
    const matchesSearch =
      !query ||
      q.title.toLowerCase().includes(query) ||
      q.content.toLowerCase().includes(query) ||
      (q.explanation && q.explanation.toLowerCase().includes(query));

    return matchesDifficulty && matchesType && matchesCourse && matchesSearch;
  });

  const questionTotalPages = Math.max(1, Math.ceil(filteredQuestions.length / questionLimit));
  const paginatedQuestions = filteredQuestions.slice(
    (questionPage - 1) * questionLimit,
    questionPage * questionLimit,
  );

  const questionChips: FilterChip[] = [
    {
      key: 'difficulty',
      label: 'سطح سختی',
      value: questionDifficultyFilter,
      displayValue:
        questionDifficultyFilter === 'EASY'
          ? 'ساده'
          : questionDifficultyFilter === 'MEDIUM'
          ? 'متوسط'
          : questionDifficultyFilter === 'HARD'
          ? 'سخت'
          : '',
    },
    {
      key: 'type',
      label: 'نوع سوال',
      value: questionTypeFilter,
      displayValue:
        questionTypeFilter === 'MULTIPLE_CHOICE'
          ? 'چهارگزینه‌ای'
          : questionTypeFilter === 'TRUE_FALSE'
          ? 'صحیح / غلط'
          : questionTypeFilter === 'ESSAY' || questionTypeFilter === 'DESCRIPTIVE'
          ? 'تشریحی'
          : '',
    },
    {
      key: 'course',
      label: 'درس',
      value: questionCourseFilter,
      displayValue:
        questionCourseFilter !== 'ALL'
          ? courses.find((c) => c.id === questionCourseFilter)?.name || ''
          : '',
    },
  ];

  if (loading && exams.length === 0) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-brand-600" />
            سامانه مدیریت و برگزاری آزمون‌های هوشمند
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            تعریف آزمون آنلاین، بانک سوالات، انتساب به کلاس، تصحیح خودکار و تشریحی و صدور کارنامه
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsBankModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
          >
            <HelpCircle className="w-4 h-4 text-slate-500" />
            بانک سوالات ({questions.length})
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-brand-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            تعریف آزمون جدید
          </button>
        </div>
      </div>

      {/* Exams List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-base">فهرست آزمون‌ها</h3>
          <span className="text-xs text-slate-500 font-medium">تعداد کل: {exams.length} آزمون</span>
        </div>

        {/* Exams FilterBar */}
        <div className="p-4 bg-slate-50/50 border-b border-slate-100">
          <FilterBar
            searchValue={examSearch}
            onSearchChange={(val) => {
              setExamSearch(val);
              setExamPage(1);
            }}
            searchPlaceholder="جستجو در عنوان، درس، کلاس یا توضیحات آزمون..."
            chips={examChips}
            onRemoveChip={(key) => {
              if (key === 'status') setExamStatusFilter('ALL');
              if (key === 'course') setExamCourseFilter('ALL');
              if (key === 'class') setExamClassFilter('ALL');
              setExamPage(1);
            }}
            onClearAllChips={() => {
              setExamStatusFilter('ALL');
              setExamCourseFilter('ALL');
              setExamClassFilter('ALL');
              setExamSearch('');
              setExamPage(1);
            }}
            resultCount={filteredExams.length}
            filtersContent={
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                    وضعیت آزمون:
                  </label>
                  <select
                    value={examStatusFilter}
                    onChange={(e) => {
                      setExamStatusFilter(e.target.value);
                      setExamPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  >
                    <option value="ALL">همه وضعیت‌ها</option>
                    <option value="DRAFT">پیش‌نویس</option>
                    <option value="SCHEDULED">برنامه‌ریزی‌شده</option>
                    <option value="ACTIVE">در حال برگزاری</option>
                    <option value="COMPLETED">پایان‌یافته</option>
                    <option value="CANCELLED">لغوشده</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                    درس مربوطه:
                  </label>
                  <select
                    value={examCourseFilter}
                    onChange={(e) => {
                      setExamCourseFilter(e.target.value);
                      setExamPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  >
                    <option value="ALL">همه درس‌ها</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                    کلاس مربوطه:
                  </label>
                  <select
                    value={examClassFilter}
                    onChange={(e) => {
                      setExamClassFilter(e.target.value);
                      setExamPage(1);
                    }}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  >
                    <option value="ALL">همه کلاس‌ها</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            }
          />
        </div>

        <div className="divide-y divide-slate-100">
          {filteredExams.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={
                  examSearch ||
                  examStatusFilter !== 'ALL' ||
                  examCourseFilter !== 'ALL' ||
                  examClassFilter !== 'ALL'
                    ? 'آزمونی با معیارهای جستجوی جاری یافت نشد'
                    : 'هنوز آزمونی تعریف نشده است'
                }
                description={
                  examSearch ||
                  examStatusFilter !== 'ALL' ||
                  examCourseFilter !== 'ALL' ||
                  examClassFilter !== 'ALL'
                    ? 'لطفاً عبارت جستجو را اصلاح کرده یا فیلترهای اعمال‌شده را پاک کنید.'
                    : 'با استفاده از دکمه «تعریف آزمون جدید» اولین آزمون را بسازید.'
                }
                action={
                  examSearch ||
                  examStatusFilter !== 'ALL' ||
                  examCourseFilter !== 'ALL' ||
                  examClassFilter !== 'ALL' ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setExamSearch('');
                        setExamStatusFilter('ALL');
                        setExamCourseFilter('ALL');
                        setExamClassFilter('ALL');
                        setExamPage(1);
                      }}
                    >
                      پاک کردن فیلترها
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            paginatedExams.map((exam) => {
              const statusInfo = translateExamStatus(exam.status);
              return (
                <div key={exam.id} className="p-5 hover:bg-slate-50/60 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h4 className="font-bold text-slate-800 text-sm">{exam.title}</h4>
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${statusInfo.bg}`}>
                        {statusInfo.label}
                      </span>
                      {exam.isPublished && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          کارنامه منتشر شد
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                      <span>درس: <strong className="text-slate-700">{exam.course?.name}</strong></span>
                      <span>کلاس: <strong className="text-slate-700">{exam.class?.name}</strong></span>
                      <span>مدت: <strong className="text-slate-700">{exam.durationMinutes} دقیقه</strong></span>
                      <span>نمره کل: <strong className="text-slate-700">{exam.totalScore}</strong></span>
                      <span>سوالات: <strong className="text-slate-700">{exam._count?.examQuestions || 0} عدد</strong></span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-3">
                      <span>شروع: {formatDate(exam.startAt)}</span>
                      <span>پایان: {formatDate(exam.endAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center flex-wrap">
                    {/* View Details Button */}
                    <button
                      onClick={() => {
                        setSelectedExamDetail(exam);
                        setIsExamDrawerOpen(true);
                      }}
                      className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                      title="مشاهده جزئیات کامل آزمون"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {exam.status === 'DRAFT' && (
                      <>
                        <button
                          onClick={async () => {
                            try {
                              const fullExam = await api.get<Exam>(`/exams/${exam.id}`);
                              setSelectedExam(fullExam);
                            } catch {
                              setSelectedExam(exam);
                            }
                            setIsAddQuestionModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          افزودن سوال
                        </button>
                        <button
                          onClick={() => handlePublishExam(exam.id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          انتشار و فعال‌سازی
                        </button>
                      </>
                    )}

                    {(exam.status === 'ACTIVE' || exam.status === 'COMPLETED' || exam.status === 'SCHEDULED') && (
                      <button
                        onClick={() => openGrading(exam)}
                        className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        کارتابل تصحیح ({exam._count?.attempts || 0})
                      </button>
                    )}

                    <button
                      onClick={() => openResults(exam)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      نتایج و آمار
                    </button>

                    {exam.status === 'COMPLETED' && !exam.isPublished && (
                      <button
                        onClick={() => handlePublishResults(exam.id)}
                        className="px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-xs font-bold transition"
                      >
                        انتشار کارنامه
                      </button>
                    )}

                    {['DRAFT', 'SCHEDULED', 'ACTIVE'].includes(exam.status) && (
                      <button
                        onClick={() => handleOpenEditExam(exam)}
                        className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                        title="ویرایش مشخصات آزمون"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}

                    {['SCHEDULED', 'ACTIVE'].includes(exam.status) && (
                      <button
                        onClick={() => handleCancelExam(exam.id)}
                        className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                        title="لغو آزمون"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    )}

                    {['DRAFT', 'CANCELLED'].includes(exam.status) && (
                      <button
                        onClick={() => handleDeleteExam(exam.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="حذف آزمون"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Exams Pagination */}
        <div className="p-4 border-t border-slate-100">
          <Pagination
            currentPage={examPage}
            totalPages={examTotalPages}
            onPageChange={setExamPage}
            limit={examLimit}
            onLimitChange={(l) => {
              setExamLimit(l);
              setExamPage(1);
            }}
            totalItems={filteredExams.length}
          />
        </div>
      </div>

      {/* Modal 1: Create Exam */}
      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="تعریف آزمون جدید">
        <form onSubmit={handleCreateExam} className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 bg-rose-50 text-rose-700 rounded-xl border border-rose-200">{formError}</div>
          )}
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان آزمون</label>
            <input
              type="text"
              required
              value={newExam.title}
              onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
              placeholder="مثال: آزمون میان‌ترم حسابان ۱ - فصل توابع"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">درس مربوطه</label>
              <select
                value={newExam.courseId}
                onChange={(e) => setNewExam({ ...newExam, courseId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کلاس مخاطب</label>
              <select
                value={newExam.classId}
                onChange={(e) => setNewExam({ ...newExam, classId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} (پایه {c.gradeLevel})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">مدت زمان (دقیقه)</label>
              <input
                type="number"
                min="5"
                max="300"
                value={newExam.durationMinutes}
                onChange={(e) => setNewExam({ ...newExam, durationMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نمره کل</label>
              <input
                type="number"
                step="0.5"
                value={newExam.totalScore}
                onChange={(e) => setNewExam({ ...newExam, totalScore: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">حد نصاب قبولی</label>
              <input
                type="number"
                step="0.5"
                value={newExam.passingScore}
                onChange={(e) => setNewExam({ ...newExam, passingScore: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">تاریخ و ساعت شروع</label>
              <input
                type="datetime-local"
                required
                value={newExam.startAt}
                onChange={(e) => setNewExam({ ...newExam, startAt: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">تاریخ و ساعت پایان</label>
              <input
                type="datetime-local"
                required
                value={newExam.endAt}
                onChange={(e) => setNewExam({ ...newExam, endAt: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={newExam.shuffleQuestions}
                onChange={(e) => setNewExam({ ...newExam, shuffleQuestions: e.target.checked })}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              چینش تصادفی سوالات برای هر دانش‌آموز
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={newExam.showResultsImmediately}
                onChange={(e) => setNewExam({ ...newExam, showResultsImmediately: e.target.checked })}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              نمایش آنی نتیجه و درصد به دانش‌آموز بلافاصله پس از ثبت آزمون
            </label>
          </div>

          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ثبت پیش‌نویس آزمون
          </button>
        </form>
      </Modal>

      {/* Modal 2: Question Bank Manager */}
      <Modal isOpen={isBankModalOpen} onClose={() => setIsBankModalOpen(false)} title="بانک سوالات درس و ثبت سوال جدید">
        <div className="space-y-6 text-xs">
          {/* Create Question Form */}
          <form onSubmit={handleCreateQuestion} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-800 text-sm">طراحی و افزودن سوال جدید به بانک</h4>
            <div>
              <label className="block font-bold text-slate-700 mb-1">عنوان سوال</label>
              <input
                type="text"
                required
                value={newQuestion.title}
                onChange={(e) => setNewQuestion({ ...newQuestion, title: e.target.value })}
                placeholder="مثال: محاسبه برد تابع درجه دوم"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">صورت کامل سوال</label>
              <textarea
                rows={3}
                required
                value={newQuestion.content}
                onChange={(e) => setNewQuestion({ ...newQuestion, content: e.target.value })}
                placeholder="متن کامل سوال، مفروضات و فرمول‌ها (مثال: $f(x) = ax^2 + bx + c$)..."
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                <span>💡 پشتیبانی از فرمول‌های ریاضی: $فرمول$ درون‌متنی یا $$فرمول$$ بلوکی</span>
              </div>
              {newQuestion.content && (newQuestion.content.includes('$') || newQuestion.content.includes('$$')) && (
                <div className="mt-1.5 p-2 bg-slate-100 rounded border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">پیش‌نمایش فرمول:</span>
                  <MathRenderer content={newQuestion.content} />
                </div>
              )}
            </div>

            {/* Question Body Images */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-brand-600" />
                  تصاویر صورت سوال (نمودار، شکل هندسی، مدار و...)
                </span>
                <label className="px-2.5 py-1 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-lg text-xs font-bold cursor-pointer transition flex items-center gap-1">
                  <UploadCloud className="w-3.5 h-3.5" />
                  {isUploadingMedia ? 'در حال بارگذاری...' : 'افزودن تصویر'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploadingMedia}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadQuestionImage(f, 'QUESTION_BODY');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {questionMedia.filter((m) => m.purpose === 'QUESTION_BODY').length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {questionMedia
                    .filter((m) => m.purpose === 'QUESTION_BODY')
                    .map((m) => (
                      <div key={m.id} className="relative group rounded-lg overflow-hidden border border-slate-300 bg-white">
                        <a href={m.url} target="_blank" rel="noopener noreferrer">
                          <img src={m.url} alt={m.originalName} className="h-16 w-16 object-cover" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setQuestionMedia((prev) => prev.filter((item) => item.id !== m.id))}
                          className="absolute top-0.5 left-0.5 bg-rose-600 text-white rounded-full p-0.5 hover:bg-rose-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">نوع سوال</label>
                <select
                  value={newQuestion.type}
                  onChange={(e) => setNewQuestion({ ...newQuestion, type: e.target.value as any })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                >
                  <option value="MULTIPLE_CHOICE">چهارگزینه‌ای (تستی)</option>
                  <option value="TRUE_FALSE">صحیح / غلط</option>
                  <option value="SHORT_ANSWER">پاسخ کوتاه</option>
                  <option value="ESSAY">تشریحی</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">سطح دشواری</label>
                <select
                  value={newQuestion.difficulty}
                  onChange={(e) => setNewQuestion({ ...newQuestion, difficulty: e.target.value as any })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                >
                  <option value="EASY">ساده</option>
                  <option value="MEDIUM">متوسط</option>
                  <option value="HARD">دشوار</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">نمره پیش‌فرض</label>
                <input
                  type="number"
                  step="0.5"
                  value={newQuestion.defaultScore}
                  onChange={(e) => setNewQuestion({ ...newQuestion, defaultScore: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            {/* Options list for MCQ */}
            {newQuestion.type === 'MULTIPLE_CHOICE' && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-700">گزینه‌ها (گزینه صحیح و تصویر هر گزینه را تعیین فرمایید):</span>
                {newQuestion.options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={opt.isCorrect}
                      onChange={() => {
                        const updated = newQuestion.options.map((o, i) => ({ ...o, isCorrect: i === idx }));
                        setNewQuestion({ ...newQuestion, options: updated });
                      }}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      required
                      value={opt.text}
                      onChange={(e) => {
                        const updated = [...newQuestion.options];
                        updated[idx].text = e.target.value;
                        setNewQuestion({ ...newQuestion, options: updated });
                      }}
                      placeholder={`متن گزینه ${idx + 1}`}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
                    />

                    {/* Option image button & preview */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer transition"
                        title="افزودن تصویر برای این گزینه"
                      >
                        <ImageIcon className="w-4 h-4" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadOptionImage(idx, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {opt.mediaUrl && (
                        <div className="relative group rounded-lg border border-slate-300 overflow-hidden">
                          <img src={opt.mediaUrl} alt="تصویر گزینه" className="h-8 w-8 object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = [...newQuestion.options];
                              updated[idx] = { ...updated[idx], mediaId: '', mediaUrl: '' };
                              setNewQuestion({ ...newQuestion, options: updated });
                            }}
                            className="absolute inset-0 bg-rose-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                            title="حذف تصویر گزینه"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {newQuestion.type === 'TRUE_FALSE' && (
              <div className="flex items-center gap-4 pt-2">
                <span className="font-bold text-slate-700">پاسخ صحیح:</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="tf"
                    checked={newQuestion.options[0]?.isCorrect}
                    onChange={() => {
                      setNewQuestion({
                        ...newQuestion,
                        options: [
                          { text: 'صحیح', isCorrect: true, mediaId: '', mediaUrl: '' },
                          { text: 'غلط', isCorrect: false, mediaId: '', mediaUrl: '' },
                        ],
                      });
                    }}
                  />
                  صحیح
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="tf"
                    checked={newQuestion.options[1]?.isCorrect}
                    onChange={() => {
                      setNewQuestion({
                        ...newQuestion,
                        options: [
                          { text: 'صحیح', isCorrect: false, mediaId: '', mediaUrl: '' },
                          { text: 'غلط', isCorrect: true, mediaId: '', mediaUrl: '' },
                        ],
                      });
                    }}
                  />
                  غلط
                </label>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">پاسخ تشریحی و راهنما</label>
                <label className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-bold cursor-pointer transition flex items-center gap-1">
                  <UploadCloud className="w-3 h-3" />
                  تصویر راه حل
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadQuestionImage(f, 'QUESTION_EXPLANATION');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={newQuestion.explanation}
                onChange={(e) => setNewQuestion({ ...newQuestion, explanation: e.target.value })}
                placeholder="توضیحات تکمیلی یا روش حل تشریحی برای نمایش در کارنامه (پشتیبانی از فرمول‌های $ریاضی$)..."
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg"
              />
              {newQuestion.explanation && (newQuestion.explanation.includes('$') || newQuestion.explanation.includes('$$')) && (
                <div className="mt-1.5 p-2 bg-slate-100 rounded border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-bold block mb-0.5">پیش‌نمایش فرمول پاسخ‌نامه:</span>
                  <MathRenderer content={newQuestion.explanation} />
                </div>
              )}
              {questionMedia.filter((m) => m.purpose === 'QUESTION_EXPLANATION').length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {questionMedia
                    .filter((m) => m.purpose === 'QUESTION_EXPLANATION')
                    .map((m) => (
                      <div key={m.id} className="relative group rounded-lg overflow-hidden border border-blue-300 bg-white">
                        <a href={m.url} target="_blank" rel="noopener noreferrer">
                          <img src={m.url} alt={m.originalName} className="h-14 w-14 object-cover" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setQuestionMedia((prev) => prev.filter((item) => item.id !== m.id))}
                          className="absolute top-0.5 left-0.5 bg-rose-600 text-white rounded-full p-0.5 hover:bg-rose-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <button type="submit" className="w-full py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-lg transition">
              ذخیره در بانک سوالات
            </button>
          </form>

          {/* List Existing Bank Questions */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-800 text-sm">سوالات موجود در بانک</h4>
              <span className="text-[11px] text-slate-500 font-medium">تعداد کل: {questions.length} سوال</span>
            </div>

            {/* Questions FilterBar */}
            <FilterBar
              searchValue={questionSearch}
              onSearchChange={(val) => {
                setQuestionSearch(val);
                setQuestionPage(1);
              }}
              searchPlaceholder="جستجو در عنوان، متن یا راه حل سوال..."
              chips={questionChips}
              onRemoveChip={(key) => {
                if (key === 'difficulty') setQuestionDifficultyFilter('ALL');
                if (key === 'type') setQuestionTypeFilter('ALL');
                if (key === 'course') setQuestionCourseFilter('ALL');
                setQuestionPage(1);
              }}
              onClearAllChips={() => {
                setQuestionDifficultyFilter('ALL');
                setQuestionTypeFilter('ALL');
                setQuestionCourseFilter('ALL');
                setQuestionSearch('');
                setQuestionPage(1);
              }}
              resultCount={filteredQuestions.length}
              filtersContent={
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      سطح سختی:
                    </label>
                    <select
                      value={questionDifficultyFilter}
                      onChange={(e) => {
                        setQuestionDifficultyFilter(e.target.value);
                        setQuestionPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    >
                      <option value="ALL">همه سطوح</option>
                      <option value="EASY">ساده</option>
                      <option value="MEDIUM">متوسط</option>
                      <option value="HARD">سخت</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      نوع سوال:
                    </label>
                    <select
                      value={questionTypeFilter}
                      onChange={(e) => {
                        setQuestionTypeFilter(e.target.value);
                        setQuestionPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    >
                      <option value="ALL">همه انواع</option>
                      <option value="MULTIPLE_CHOICE">چهارگزینه‌ای</option>
                      <option value="TRUE_FALSE">صحیح / غلط</option>
                      <option value="ESSAY">تشریحی</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      درس مربوطه:
                    </label>
                    <select
                      value={questionCourseFilter}
                      onChange={(e) => {
                        setQuestionCourseFilter(e.target.value);
                        setQuestionPage(1);
                      }}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                    >
                      <option value="ALL">همه درس‌ها</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              }
            />

            <div className="space-y-2">
              {filteredQuestions.length === 0 ? (
                <EmptyState
                  title={
                    questionSearch ||
                    questionDifficultyFilter !== 'ALL' ||
                    questionTypeFilter !== 'ALL' ||
                    questionCourseFilter !== 'ALL'
                      ? 'سوالی با معیارهای جستجوی جاری یافت نشد'
                      : 'هنوز سوالی در بانک سوالات تعریف نشده است'
                  }
                  description={
                    questionSearch ||
                    questionDifficultyFilter !== 'ALL' ||
                    questionTypeFilter !== 'ALL' ||
                    questionCourseFilter !== 'ALL'
                      ? 'لطفاً فیلترها را بررسی و بازنشانی کنید.'
                      : 'از فرم بالا برای ثبت اولین سوال در این درس استفاده کنید.'
                  }
                  action={
                    questionSearch ||
                    questionDifficultyFilter !== 'ALL' ||
                    questionTypeFilter !== 'ALL' ||
                    questionCourseFilter !== 'ALL' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setQuestionSearch('');
                          setQuestionDifficultyFilter('ALL');
                          setQuestionTypeFilter('ALL');
                          setQuestionCourseFilter('ALL');
                          setQuestionPage(1);
                        }}
                      >
                        پاک کردن فیلترها
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                paginatedQuestions.map((q) => (
                  <div key={q.id} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="font-bold text-slate-800">{q.title}</div>
                      <MathRenderer content={q.content} as="p" className="text-[11px] text-slate-500 line-clamp-1" />
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                        <span>نوع: {q.type === 'MULTIPLE_CHOICE' ? 'چهارگزینه‌ای' : q.type === 'TRUE_FALSE' ? 'صحیح/غلط' : 'تشریحی'}</span>
                        <span>سختی: {q.difficulty === 'EASY' ? 'ساده' : q.difficulty === 'MEDIUM' ? 'متوسط' : 'سخت'}</span>
                        <span>نمره پیش‌فرض: {q.defaultScore}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedQuestionDetail(q);
                          setIsQuestionDrawerOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                        title="مشاهده جزئیات سوال"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditQuestion(q)}
                        className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                        title="ویرایش سوال"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="حذف سوال"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Questions Pagination */}
            <div className="pt-2">
              <Pagination
                currentPage={questionPage}
                totalPages={questionTotalPages}
                onPageChange={setQuestionPage}
                limit={questionLimit}
                onLimitChange={(l) => {
                  setQuestionLimit(l);
                  setQuestionPage(1);
                }}
                totalItems={filteredQuestions.length}
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Modal 3: Add Question to Exam */}
      <Modal isOpen={isAddQuestionModalOpen} onClose={() => setIsAddQuestionModalOpen(false)} title={`افزودن سوال به ${selectedExam?.title}`}>
        <form onSubmit={handleAddQuestionToExam} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">انتخاب از بانک سوالات</label>
            <select
              value={selectedBankQuestionId}
              onChange={(e) => setSelectedBankQuestionId(e.target.value)}
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="">-- یک سوال انتخاب کنید --</option>
              {questions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title} ({q.type} - پیش‌فرض: {q.defaultScore})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">بارم این سوال در آزمون</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              required
              value={questionScore}
              onChange={(e) => setQuestionScore(Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-brand-700"
            />
          </div>

          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            الحاق سوال به آزمون
          </button>

          {/* Currently Attached Questions */}
          {selectedExam && selectedExam.examQuestions && selectedExam.examQuestions.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <h5 className="font-bold text-slate-700">سوالات الصاق‌شده به این آزمون ({selectedExam.examQuestions.length}):</h5>
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {selectedExam.examQuestions.map((eq: any) => (
                  <div key={eq.id} className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800">{eq.question?.title || 'سوال'}</span>
                      <span className="text-[10px] text-brand-600 mr-2 font-mono">بارم: {eq.score}</span>
                    </div>
                    {selectedExam.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestionFromExam(eq.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                        title="حذف از آزمون"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Modal 4: Submissions and Grading */}
      <Modal isOpen={isGradingModalOpen} onClose={() => setIsGradingModalOpen(false)} title={`کارتابل تصحیح: ${selectedExam?.title}`}>
        <div className="space-y-4 text-xs">
          {!selectedAttempt ? (
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-sm">لیست جلسات شرکت دانش‌آموزان</h4>
              {submissions.length === 0 ? (
                <p className="text-slate-400 p-4 text-center">هنوز هیچ دانش‌آموزی در این آزمون شرکت نکرده است.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {submissions.map((sub) => (
                    <div key={sub.id} className="p-3.5 flex items-center justify-between bg-white hover:bg-slate-50 transition">
                      <div>
                        <span className="font-bold text-slate-800 text-sm">
                          {sub.student?.user?.firstName} {sub.student?.user?.lastName}
                        </span>
                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-3">
                          <span>وضعیت: <strong>{sub.status}</strong></span>
                          <span>نمره ثبت‌شده: <strong>{sub.score ?? 'در انتظار تصحیح'}</strong></span>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedAttempt(sub);
                          const initialGrades: any = {};
                          sub.answers?.forEach((a) => {
                            initialGrades[a.id] = {
                              score: a.score ?? 0,
                              feedback: a.teacherFeedback || '',
                            };
                          });
                          setGradingScores(initialGrades);
                          setTeacherNotes(sub.teacherNotes || '');
                        }}
                        className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition"
                      >
                        بررسی و ثبت نمره
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-xl border border-purple-200">
                <span className="font-bold text-purple-900">
                  تصحیح برگه: {selectedAttempt.student?.user?.firstName} {selectedAttempt.student?.user?.lastName}
                </span>
                <button
                  onClick={() => setSelectedAttempt(null)}
                  className="text-xs text-purple-700 underline font-bold"
                >
                  بازگشت به لیست
                </button>
              </div>

              {/* List Answers */}
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {selectedAttempt.answers?.map((ans, idx) => {
                  const snap = (ans.examQuestion?.questionSnapshot as any) || {};
                  const isSubjective = snap.type === 'ESSAY' || snap.type === 'SHORT_ANSWER';

                  return (
                    <div key={ans.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">سوال {idx + 1}: {snap.title}</span>
                        <span className="text-[11px] font-bold text-slate-500">بارم: {ans.examQuestion?.score} نمره</span>
                      </div>
                      <MathRenderer content={snap.content} as="p" className="text-slate-700" />

                      <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                        <span className="text-[11px] font-bold text-slate-500 block mb-1">پاسخ ثبت‌شده دانش‌آموز:</span>
                        {isSubjective ? (
                          <p className="text-slate-800 font-medium">{ans.textAnswer || '(پاسخی ثبت نشده است)'}</p>
                        ) : (
                          <div className="text-slate-800">
                            گزینه انتخابی: {ans.selectedOptionIds.join(', ') || 'بی‌پاسخ'}
                            <span className="mr-2 text-xs font-bold">
                              {ans.isCorrect ? '✅ پاسخ صحیح' : '❌ پاسخ نادرست'} (نمره خودکار: {ans.score})
                            </span>
                          </div>
                        )}

                        {/* Student Handwritten Photos */}
                        {ans.mediaAttachments &&
                          ans.mediaAttachments.filter((m: any) => m.purpose === 'STUDENT_ANSWER').length > 0 && (
                            <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5">
                              <span className="text-[11px] font-bold text-slate-500 block">
                                تصاویر پاسخ دست‌نویس دانش‌آموز:
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {ans.mediaAttachments
                                  .filter((m: any) => m.purpose === 'STUDENT_ANSWER')
                                  .map((att: any) => (
                                    <a
                                      key={att.id}
                                      href={att.media?.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <img
                                        src={att.media?.url}
                                        alt="پاسخ دست‌نویس"
                                        className="h-20 w-20 object-cover rounded-lg border border-slate-200 hover:opacity-90 transition"
                                      />
                                    </a>
                                  ))}
                              </div>
                            </div>
                          )}
                      </div>

                      {/* Manual Grade Inputs for Subjective */}
                      {isSubjective && (
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">نمره داده‌شده</label>
                            <input
                              type="number"
                              step="0.5"
                              max={ans.examQuestion?.score}
                              value={gradingScores[ans.id]?.score ?? 0}
                              onChange={(e) =>
                                setGradingScores({
                                  ...gradingScores,
                                  [ans.id]: {
                                    ...gradingScores[ans.id],
                                    score: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-bold text-emerald-700"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block font-bold text-slate-700 mb-1">یادداشت و بازخورد دبیر</label>
                            <input
                              type="text"
                              value={gradingScores[ans.id]?.feedback ?? ''}
                              onChange={(e) =>
                                setGradingScores({
                                  ...gradingScores,
                                  [ans.id]: {
                                    ...gradingScores[ans.id],
                                    feedback: e.target.value,
                                  },
                                })
                              }
                              placeholder="توضیح دبیر درباره نحوه پاسخ دانش‌آموز..."
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                            />

                            {/* Teacher feedback image upload */}
                            <div className="mt-2 space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-purple-900">
                                  پیوست تصویر تصحیح/توضیح دبیر:
                                </span>
                                <label className="px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded text-[11px] font-bold cursor-pointer transition flex items-center gap-1">
                                  <UploadCloud className="w-3.5 h-3.5" />
                                  افزودن تصویر
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleUploadFeedbackImage(ans.id, f);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                              </div>
                              {gradingFeedbackMedia[ans.id] && gradingFeedbackMedia[ans.id].length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {gradingFeedbackMedia[ans.id].map((m, mIdx) => (
                                    <div
                                      key={m.id}
                                      className="relative group rounded-lg overflow-hidden border border-purple-300 bg-white"
                                    >
                                      <a href={m.url} target="_blank" rel="noopener noreferrer">
                                        <img src={m.url} alt="بازخورد دبیر" className="h-14 w-14 object-cover" />
                                      </a>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated = gradingFeedbackMedia[ans.id].filter(
                                            (_, i) => i !== mIdx,
                                          );
                                          setGradingFeedbackMedia({
                                            ...gradingFeedbackMedia,
                                            [ans.id]: updated,
                                          });
                                        }}
                                        className="absolute top-0.5 left-0.5 bg-rose-600 text-white rounded-full p-0.5"
                                        title="حذف تصویر"
                                      >
                                        <X className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">یادداشت نهایی دبیر برای برگه این دانش‌آموز</label>
                <textarea
                  rows={2}
                  value={teacherNotes}
                  onChange={(e) => setTeacherNotes(e.target.value)}
                  placeholder="جمع‌بندی عملکرد دانش‌آموز..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <button
                onClick={() => handleGradeAttempt(selectedAttempt.id)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm transition"
              >
                ثبت نهایی تصحیح و صدور نمره کل
              </button>
            </div>
          )}
        </div>
      </Modal>

      {/* Modal 5: Results & Analytics */}
      <Modal isOpen={isResultsModalOpen} onClose={() => setIsResultsModalOpen(false)} title={`کارنامه و آمار: ${selectedExam?.title}`}>
        <div className="space-y-4 text-xs">
          {examResultsData && (
            <>
              {/* Stats overview */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-center">
                  <span className="text-[11px] text-blue-700">شرکت‌کنندگان</span>
                  <p className="text-base font-bold text-blue-900 mt-0.5">{examResultsData.stats?.totalStudents} نفر</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-center">
                  <span className="text-[11px] text-purple-700">میانگین نمرات</span>
                  <p className="text-base font-bold text-purple-900 mt-0.5">{examResultsData.stats?.averageScore}</p>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
                  <span className="text-[11px] text-emerald-700">تعداد قبولی</span>
                  <p className="text-base font-bold text-emerald-900 mt-0.5">{examResultsData.stats?.passedCount} نفر</p>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-center">
                  <span className="text-[11px] text-amber-700">درصد قبولی</span>
                  <p className="text-base font-bold text-amber-900 mt-0.5">{examResultsData.stats?.passRate}٪</p>
                </div>
              </div>

              {/* Student Results Table */}
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-right border-collapse min-w-[500px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                      <th className="p-2.5">دانش‌آموز</th>
                      <th className="p-2.5">نمره کسب‌شده</th>
                      <th className="p-2.5">درصد</th>
                      <th className="p-2.5">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {examResultsData.results?.map((r: any) => (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="p-2.5 font-bold text-slate-800">
                          {r.student?.user?.firstName} {r.student?.user?.lastName}
                        </td>
                        <td className="p-2.5 font-bold text-slate-700">
                          {r.totalScore} / {r.maxScore}
                        </td>
                        <td className="p-2.5 font-bold text-slate-700">{r.percentage?.toFixed(1)}٪</td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.isPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {r.isPassed ? 'قبول' : 'مردود'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Modal>

      {/* Edit Exam Modal */}
      <Modal isOpen={isEditExamModalOpen} onClose={() => setIsEditExamModalOpen(false)} title="ویرایش اطلاعات آزمون">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditExam} className="space-y-4 text-xs">
          {editExam.status === 'ACTIVE' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px]">
              ⚠️ آزمون در حال برگزاری است. تغییر کلاس، درس و بارم کل طبق ماشین وضعیت مسدود است. فقط عنوان، شرح، مهلت پایان و نمره قبولی قابل تنظیم است.
            </div>
          )}
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان آزمون</label>
            <input
              type="text"
              required
              value={editExam.title}
              onChange={(e) => setEditExam({ ...editExam, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">شرح و توضیحات آزمون</label>
            <textarea
              rows={2}
              value={editExam.description}
              onChange={(e) => setEditExam({ ...editExam, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">مدت زمان (دقیقه)</label>
              <input
                type="number"
                min="5"
                required
                value={editExam.durationMinutes}
                onChange={(e) => setEditExam({ ...editExam, durationMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نمره کل</label>
              <input
                type="number"
                min="1"
                required
                disabled={editExam.status === 'ACTIVE'}
                value={editExam.totalScore}
                onChange={(e) => setEditExam({ ...editExam, totalScore: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">حداقل نمره قبولی</label>
              <input
                type="number"
                min="0"
                required
                value={editExam.passingScore}
                onChange={(e) => setEditExam({ ...editExam, passingScore: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">زمان شروع</label>
              <input
                type="datetime-local"
                disabled={editExam.status === 'ACTIVE'}
                value={editExam.startAt}
                onChange={(e) => setEditExam({ ...editExam, startAt: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">زمان پایان</label>
              <input
                type="datetime-local"
                value={editExam.endAt}
                onChange={(e) => setEditExam({ ...editExam, endAt: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={editExam.shuffleQuestions}
                onChange={(e) => setEditExam({ ...editExam, shuffleQuestions: e.target.checked })}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              چینش تصادفی سوالات برای هر دانش‌آموز
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={editExam.shuffleOptions}
                onChange={(e) => setEditExam({ ...editExam, shuffleOptions: e.target.checked })}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              چینش تصادفی گزینه‌ها
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={editExam.showResultsImmediately}
                onChange={(e) => setEditExam({ ...editExam, showResultsImmediately: e.target.checked })}
                className="rounded text-brand-600 focus:ring-brand-500"
              />
              نمایش آنی نتیجه و درصد به دانش‌آموز پس از ثبت
            </label>
          </div>

          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات آزمون
          </button>
        </form>
      </Modal>

      {/* Edit Question Modal */}
      <Modal isOpen={isEditQuestionModalOpen} onClose={() => setIsEditQuestionModalOpen(false)} title="ویرایش سوال بانک">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditQuestion} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان سوال</label>
            <input
              type="text"
              required
              value={editQuestion.title}
              onChange={(e) => setEditQuestion({ ...editQuestion, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">صورت کامل سوال</label>
            <textarea
              rows={3}
              required
              value={editQuestion.content}
              onChange={(e) => setEditQuestion({ ...editQuestion, content: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
            {editQuestion.content && (editQuestion.content.includes('$') || editQuestion.content.includes('$$')) && (
              <div className="mt-1.5 p-2 bg-slate-100 rounded border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block mb-0.5">پیش‌نمایش فرمول:</span>
                <MathRenderer content={editQuestion.content} />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">سطح دشواری</label>
              <select
                value={editQuestion.difficulty}
                onChange={(e) => setEditQuestion({ ...editQuestion, difficulty: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="EASY">ساده</option>
                <option value="MEDIUM">متوسط</option>
                <option value="HARD">دشوار</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نمره پیش‌فرض</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                required
                value={editQuestion.defaultScore}
                onChange={(e) => setEditQuestion({ ...editQuestion, defaultScore: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">توضیحات پاسخ تشریحی</label>
            <textarea
              rows={2}
              value={editQuestion.explanation}
              onChange={(e) => setEditQuestion({ ...editQuestion, explanation: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات سوال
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

      {/* Detail Drawer: Exam */}
      <DetailDrawer
        isOpen={isExamDrawerOpen}
        onClose={() => setIsExamDrawerOpen(false)}
        title={selectedExamDetail?.title || 'مشخصات آزمون'}
        description={`شناسه: ${selectedExamDetail?.id || '—'}`}
      >
        {selectedExamDetail && (
          <div className="space-y-4">
            <DetailItem label="عنوان آزمون" value={selectedExamDetail.title} />
            <DetailItem
              label="وضعیت برگزاری"
              value={
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    translateExamStatus(selectedExamDetail.status).bg
                  }`}
                >
                  {translateExamStatus(selectedExamDetail.status).label}
                </span>
              }
            />
            <DetailItem
              label="درس مربوطه"
              value={selectedExamDetail.course?.name || 'تعیین‌نشده'}
            />
            <DetailItem
              label="کلاس مربوطه"
              value={selectedExamDetail.class?.name || 'تعیین‌نشده'}
            />
            <DetailItem
              label="مدت زمان آزمون"
              value={`${selectedExamDetail.durationMinutes} دقیقه`}
            />
            <DetailItem
              label="بارم کل نمره"
              value={`${selectedExamDetail.totalScore}`}
            />
            <DetailItem
              label="حد نصاب قبولی"
              value={`${selectedExamDetail.passingScore}`}
            />
            <DetailItem
              label="زمان شروع"
              value={formatDate(selectedExamDetail.startAt)}
            />
            <DetailItem
              label="مهلت پایان"
              value={formatDate(selectedExamDetail.endAt)}
            />
            <DetailItem
              label="تعداد سوالات آزمون"
              value={`${selectedExamDetail._count?.examQuestions || 0} عدد`}
            />
            <DetailItem
              label="تعداد شرکت‌کنندگان"
              value={`${selectedExamDetail._count?.attempts || 0} نفر`}
            />
            <DetailItem
              label="بُر زدن ترتیب سوالات"
              value={selectedExamDetail.shuffleQuestions ? 'بله' : 'خیر'}
            />
            <DetailItem
              label="بُر زدن گزینه‌ها"
              value={selectedExamDetail.shuffleOptions ? 'بله' : 'خیر'}
            />
            <DetailItem
              label="نمایش فوری کارنامه به دانش‌آموز"
              value={selectedExamDetail.showResultsImmediately ? 'بله' : 'خیر'}
            />
            {selectedExamDetail.description && (
              <DetailItem
                label="توضیحات و راهنمای آزمون"
                value={selectedExamDetail.description}
              />
            )}
          </div>
        )}
      </DetailDrawer>

      {/* Detail Drawer: Question */}
      <DetailDrawer
        isOpen={isQuestionDrawerOpen}
        onClose={() => setIsQuestionDrawerOpen(false)}
        title={selectedQuestionDetail?.title || 'جزئیات سوال'}
        description={`شناسه سوال: ${selectedQuestionDetail?.id || '—'}`}
      >
        {selectedQuestionDetail && (
          <div className="space-y-4">
            <DetailItem label="عنوان سوال" value={selectedQuestionDetail.title} />
            <DetailItem
              label="نوع سوال"
              value={
                selectedQuestionDetail.type === 'MULTIPLE_CHOICE'
                  ? 'چهارگزینه‌ای'
                  : selectedQuestionDetail.type === 'TRUE_FALSE'
                  ? 'صحیح / غلط'
                  : 'تشریحی'
              }
            />
            <DetailItem
              label="سطح سختی"
              value={
                selectedQuestionDetail.difficulty === 'EASY'
                  ? 'ساده'
                  : selectedQuestionDetail.difficulty === 'MEDIUM'
                  ? 'متوسط'
                  : 'سخت'
              }
            />
            <DetailItem
              label="بارم پیش‌فرض"
              value={`${selectedQuestionDetail.defaultScore}`}
            />
            <div className="py-2 border-t border-slate-100 dark:border-slate-800">
              <span className="block text-xs font-bold text-slate-500 mb-1.5">صورت کامل سوال:</span>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs text-slate-800 dark:text-slate-200">
                <MathRenderer content={selectedQuestionDetail.content} />
              </div>
            </div>
            {selectedQuestionDetail.options && selectedQuestionDetail.options.length > 0 && (
              <div className="py-2 border-t border-slate-100 dark:border-slate-800">
                <span className="block text-xs font-bold text-slate-500 mb-1.5">گزینه‌ها:</span>
                <div className="space-y-1.5">
                  {selectedQuestionDetail.options.map((opt: any, idx: number) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                        opt.isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{opt.text}</span>
                      {opt.isCorrect && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          گزینه صحیح
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {selectedQuestionDetail.explanation && (
              <div className="py-2 border-t border-slate-100 dark:border-slate-800">
                <span className="block text-xs font-bold text-slate-500 mb-1.5">پاسخ تشریحی و راه حل:</span>
                <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl text-xs text-blue-900 dark:text-blue-200">
                  <MathRenderer content={selectedQuestionDetail.explanation} />
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
