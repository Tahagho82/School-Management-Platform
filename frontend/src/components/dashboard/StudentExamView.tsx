'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Exam } from '../../types';
import { Modal } from '../ui/Modal';
import { MathRenderer } from '../ui/MathRenderer';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { DashboardSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import {
  FileCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Award,
  ChevronRight,
  ChevronLeft,
  Send,
  HelpCircle,
  Calendar,
  Image as ImageIcon,
  UploadCloud,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatDate } from '../../lib/utils';

export function StudentExamView() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  // Exam taking state
  const [takingExam, setTakingExam] = useState<any | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, { optionIds: string[]; text: string; media?: any[] }>
  >({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const toast = useToast();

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

  // Result modal state
  const [selectedResultExamId, setSelectedResultExamId] = useState<string | null>(null);
  const [resultData, setResultData] = useState<any | null>(null);
  const [loadingResult, setLoadingResult] = useState(false);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const data = await api.get<Exam[]>('/exams');
      setExams(data);
    } catch (err) {
      console.error('Error fetching student exams', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  // Timer effect
  useEffect(() => {
    if (!takingExam || timeLeftSeconds === null) return;

    if (timeLeftSeconds <= 0) {
      toast.warning('مهلت زمانی آزمون به پایان رسید! آزمون شما به‌صورت خودکار ثبت نهایی خواهد شد.');
      executeSubmitExam();
      return;
    }

    const interval = setInterval(() => {
      setTimeLeftSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [takingExam, timeLeftSeconds]);

  const handleStartExam = async (examId: string) => {
    try {
      const data = await api.post<any>(`/exams/${examId}/start`, {});
      setTakingExam(data);
      setCurrentQuestionIndex(0);

      // Pre-fill existing answers
      const answersMap: Record<string, { optionIds: string[]; text: string; media?: any[] }> = {};
      data.attempt?.answers?.forEach((a: any) => {
        const mediaList = a.mediaAttachments?.map((ma: any) => ma.media) || [];
        answersMap[a.examQuestionId] = {
          optionIds: a.selectedOptionIds || [],
          text: a.textAnswer || '',
          media: mediaList,
        };
      });
      setSelectedAnswers(answersMap);

      // Calculate remaining time
      const startedAt = new Date(data.attempt.startedAt).getTime();
      const durationMs = data.exam.durationMinutes * 60 * 1000;
      const endsAt = startedAt + durationMs;
      const remainingSec = Math.max(0, Math.floor((endsAt - Date.now()) / 1000));
      setTimeLeftSeconds(remainingSec);
    } catch (err: any) {
      toast.error(err.message || 'خطا در ورود به آزمون');
    }
  };

  const handleSaveCurrentAnswer = async (
    questionId: string,
    optionIds?: string[],
    textAnswer?: string,
  ) => {
    if (!takingExam) return;

    const currentOpt =
      optionIds !== undefined
        ? optionIds
        : selectedAnswers[questionId]?.optionIds || [];
    const currentText =
      textAnswer !== undefined
        ? textAnswer
        : selectedAnswers[questionId]?.text || '';
    const currentMedia = selectedAnswers[questionId]?.media || [];

    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: { optionIds: currentOpt, text: currentText, media: currentMedia },
    }));

    try {
      await api.post(`/exams/attempts/${takingExam.attempt.id}/answers`, {
        examQuestionId: questionId,
        selectedOptionIds: currentOpt,
        textAnswer: currentText,
        mediaIds: currentMedia.map((m) => m.id),
      });
    } catch (err: any) {
      console.warn('Auto-save failed', err);
    }
  };

  const handleUploadAnswerImage = async (questionId: string, file: File) => {
    if (!takingExam) return;
    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('purpose', 'STUDENT_ANSWER');
      formData.append('examAttemptId', takingExam.attempt.id);
      formData.append('examQuestionId', questionId);

      const res = await api.upload<any>('/media/upload', formData);
      const newMedia = res.media;

      const current = selectedAnswers[questionId] || { optionIds: [], text: '', media: [] };
      const updatedMedia = [
        ...(current.media || []),
        { id: newMedia.id, url: newMedia.url, originalName: newMedia.originalName },
      ];

      setSelectedAnswers((prev) => ({
        ...prev,
        [questionId]: { ...current, media: updatedMedia },
      }));

      await api.post(`/exams/attempts/${takingExam.attempt.id}/answers`, {
        examQuestionId: questionId,
        selectedOptionIds: current.optionIds,
        textAnswer: current.text,
        mediaIds: updatedMedia.map((m) => m.id),
      });
    } catch (err: any) {
      toast.error(err.message || 'خطا در بارگذاری تصویر پاسخ');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleRemoveAnswerImage = async (questionId: string, mediaId: string) => {
    if (!takingExam) return;
    const current = selectedAnswers[questionId] || { optionIds: [], text: '', media: [] };
    const updatedMedia = (current.media || []).filter((m: any) => m.id !== mediaId);

    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: { ...current, media: updatedMedia },
    }));

    try {
      await api.post(`/exams/attempts/${takingExam.attempt.id}/answers`, {
        examQuestionId: questionId,
        selectedOptionIds: current.optionIds,
        textAnswer: current.text,
        mediaIds: updatedMedia.map((m) => m.id),
      });
    } catch (err: any) {
      console.warn('Failed to sync removed image', err);
    }
  };

  const executeSubmitExam = async () => {
    if (!takingExam) return;
    setIsSubmitting(true);
    try {
      const res = await api.post<any>(`/exams/attempts/${takingExam.attempt.id}/submit`, {});
      toast.success(
        res.hasSubjectiveQuestions
          ? 'آزمون شما با موفقیت ثبت شد و پس از تصحیح سوالات تشریحی توسط دبیر، کارنامه صادر خواهد شد.'
          : `آزمون ثبت شد! نمره کسب‌شده شما: ${res.totalScore} (${res.percentage?.toFixed(1)}٪)`
      );
      setTakingExam(null);
      fetchExams();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ثبت نهایی آزمون');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitExam = () => {
    if (!takingExam) return;
    setConfirmConfig({
      isOpen: true,
      title: 'ثبت نهایی و ارسال آزمون',
      message: 'آیا از ثبت نهایی پاسخ‌ها و خروج از آزمون اطمینان دارید؟ پس از ارسال امکان تغییر وجود ندارد.',
      variant: 'primary',
      onConfirm: () => executeSubmitExam(),
    });
  };

  const handleViewResult = async (examId: string) => {
    setSelectedResultExamId(examId);
    setLoadingResult(true);
    try {
      const res = await api.get<any>(`/exams/${examId}/my-result`);
      setResultData(res);
    } catch (err: any) {
      toast.error(err.message || 'خطا در دریافت کارنامه');
      setSelectedResultExamId(null);
    } finally {
      setLoadingResult(false);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading && exams.length === 0) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-brand-600" />
            آزمون‌های آنلاین درسی من
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            شرکت در آزمون‌های تستی و تشریحی، مدیریت زمان و مشاهده کارنامه ارزیابی
          </p>
        </div>
      </div>

      {/* Exams Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exams.length === 0 ? (
          <div className="col-span-full p-12 bg-white rounded-2xl border border-slate-200 text-center text-slate-400 text-sm">
            در حال حاضر آزمون فعالی برای کلاس شما تعیین نشده است.
          </div>
        ) : (
          exams.map((exam) => {
            const assignment = exam.myAssignment;
            const attempt = exam.myAttempts?.[0];
            const hasResult = !!exam.myResult;

            const now = new Date();
            const isOpen = now >= new Date(exam.startAt) && now <= new Date(exam.endAt);
            const isCompleted = attempt?.status === 'SUBMITTED' || attempt?.status === 'GRADED' || attempt?.status === 'AUTO_SUBMITTED';

            return (
              <div
                key={exam.id}
                className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4 hover:border-brand-200 transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-1 bg-brand-50 text-brand-700 rounded-lg">
                      {exam.course?.name}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {exam.durationMinutes} دقیقه
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-800 text-sm">{exam.title}</h3>
                  {exam.description && (
                    <p className="text-xs text-slate-500 line-clamp-2">{exam.description}</p>
                  )}

                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                    <div>مهلت آزمون: <strong>{formatDate(exam.endAt)}</strong></div>
                    <div>بارم نمره: <strong>{exam.totalScore} نمره</strong> (حد نصاب: {exam.passingScore})</div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  {isCompleted ? (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        {attempt?.status === 'GRADED' ? 'تصحیح‌شده' : 'آزمون ثبت شد'}
                      </span>
                      <button
                        onClick={() => handleViewResult(exam.id)}
                        className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-lg text-xs font-bold transition flex items-center gap-1"
                      >
                        <Award className="w-3.5 h-3.5" />
                        کارنامه
                      </button>
                    </div>
                  ) : isOpen ? (
                    <button
                      onClick={() => handleStartExam(exam.id)}
                      className="w-full py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs shadow-sm shadow-brand-500/20 transition flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {attempt?.status === 'IN_PROGRESS' ? 'ادامه آزمون' : 'شروع آزمون آنلاین'}
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-slate-400">
                      {now < new Date(exam.startAt) ? 'آزمون هنوز آغاز نشده است' : 'مهلت شرکت به پایان رسیده'}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Online Exam Taking Environment */}
      {takingExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden">
            {/* Top Bar with Timer */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-bold text-sm">{takingExam.exam?.title}</h3>
                <span className="text-xs text-slate-400">
                  سوال {currentQuestionIndex + 1} از {takingExam.questions?.length}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 rounded-xl border border-slate-700 text-amber-400 font-mono font-bold text-sm">
                  <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                  <span>زمان باقیمانده: {timeLeftSeconds !== null ? formatTime(timeLeftSeconds) : '--:--'}</span>
                </div>
                <button
                  onClick={handleSubmitExam}
                  disabled={isSubmitting}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  ثبت نهایی و خروج
                </button>
              </div>
            </div>

            {/* Question Navigator Bar */}
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
              {takingExam.questions?.map((q: any, idx: number) => {
                const isAnswered =
                  selectedAnswers[q.id]?.optionIds?.length > 0 ||
                  selectedAnswers[q.id]?.text?.trim().length > 0;
                const isCurrent = idx === currentQuestionIndex;

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition shrink-0 ${
                      isCurrent
                        ? 'bg-brand-600 text-white ring-2 ring-brand-300'
                        : isAnswered
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Question Content & Options */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
              {takingExam.questions?.[currentQuestionIndex] && (() => {
                const currentQ = takingExam.questions[currentQuestionIndex];
                const isMCQ = currentQ.type === 'MULTIPLE_CHOICE' || currentQ.type === 'TRUE_FALSE';
                const isMultiSelect = currentQ.type === 'MULTIPLE_SELECT';
                const isSubjective = currentQ.type === 'SHORT_ANSWER' || currentQ.type === 'ESSAY';

                return (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <span className="font-bold text-slate-800 text-base">
                        سوال {currentQuestionIndex + 1}: {currentQ.title}
                      </span>
                      <span className="text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg font-bold">
                        بارم: {currentQ.score} نمره
                      </span>
                    </div>

                    <MathRenderer
                      content={currentQ.content}
                      as="div"
                      className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-slate-800 leading-relaxed font-medium"
                    />

                    {/* Question Body Images */}
                    {currentQ.media && currentQ.media.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {currentQ.media.map((img: any) => (
                          <a
                            key={img.id}
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-xl overflow-hidden border border-slate-200 bg-white hover:opacity-95 shadow-xs transition"
                          >
                            <img
                              src={img.url}
                              alt={img.originalName || 'تصویر سوال'}
                              className="max-h-56 max-w-full object-contain p-1"
                            />
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Options for MCQ / TF */}
                    {isMCQ && (
                      <div className="space-y-2.5">
                        <span className="text-xs font-bold text-slate-500 block mb-1">گزینه مورد نظر خود را انتخاب کنید:</span>
                        {currentQ.options?.map((opt: any) => {
                          const isSelected = selectedAnswers[currentQ.id]?.optionIds?.includes(opt.id);
                          return (
                            <label
                              key={opt.id}
                              className={`flex flex-col gap-2 p-3.5 rounded-xl border cursor-pointer transition ${
                                isSelected
                                  ? 'bg-brand-50/80 border-brand-300 text-brand-900 font-bold shadow-xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <input
                                  type="radio"
                                  name={`q-${currentQ.id}`}
                                  checked={isSelected}
                                  onChange={() => handleSaveCurrentAnswer(currentQ.id, [opt.id], undefined)}
                                  className="text-brand-600 focus:ring-brand-500"
                                />
                                <MathRenderer content={opt.text} as="span" className="text-sm" />
                              </div>
                              {opt.media && opt.media.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-1 mr-7">
                                  {opt.media.map((img: any) => (
                                    <img
                                      key={img.id}
                                      src={img.url}
                                      alt="تصویر گزینه"
                                      className="max-h-28 rounded-lg border border-slate-200 object-contain bg-white"
                                    />
                                  ))}
                                </div>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {/* Options for Multi-Select */}
                    {isMultiSelect && (
                      <div className="space-y-2.5">
                        <span className="text-xs font-bold text-slate-500 block mb-1">گزینه‌های صحیح را علامت بزنید:</span>
                        {currentQ.options?.map((opt: any) => {
                          const isSelected = selectedAnswers[currentQ.id]?.optionIds?.includes(opt.id);
                          return (
                            <label
                              key={opt.id}
                              className={`flex flex-col gap-2 p-3.5 rounded-xl border cursor-pointer transition ${
                                isSelected
                                  ? 'bg-brand-50/80 border-brand-300 text-brand-900 font-bold shadow-xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {
                                    const currentIds = selectedAnswers[currentQ.id]?.optionIds || [];
                                    const nextIds = isSelected
                                      ? currentIds.filter((id) => id !== opt.id)
                                      : [...currentIds, opt.id];
                                    handleSaveCurrentAnswer(currentQ.id, nextIds, undefined);
                                  }}
                                  className="rounded text-brand-600 focus:ring-brand-500"
                                />
                                <MathRenderer content={opt.text} as="span" className="text-sm" />
                              </div>
                              {opt.media && opt.media.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-1 mr-7">
                                  {opt.media.map((img: any) => (
                                    <img
                                      key={img.id}
                                      src={img.url}
                                      alt="تصویر گزینه"
                                      className="max-h-28 rounded-lg border border-slate-200 object-contain bg-white"
                                    />
                                  ))}
                                </div>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {/* Textarea for Subjective */}
                    {isSubjective && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-slate-500 block mb-1">پاسخ تشریحی خود را بنویسید:</span>
                          <textarea
                            rows={5}
                            value={selectedAnswers[currentQ.id]?.text || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [currentQ.id]: {
                                  optionIds: [],
                                  text: val,
                                  media: prev[currentQ.id]?.media || [],
                                },
                              }));
                            }}
                            onBlur={(e) => handleSaveCurrentAnswer(currentQ.id, [], e.target.value)}
                            placeholder="متن کامل پاسخ تشریحی خود را اینجا تایپ فرمایید..."
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 text-sm leading-relaxed"
                          />
                          <span className="text-[11px] text-slate-400">
                            (پاسخ شما به محض خروج از این باکس به‌صورت خودکار ذخیره می‌گردد)
                          </span>
                        </div>

                        {/* Handwritten photo solution upload */}
                        <div className="p-4 bg-purple-50/60 rounded-xl border border-purple-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                              <ImageIcon className="w-4 h-4 text-purple-600" />
                              تصویر پاسخ دست‌نویس / چرک‌نویس
                            </span>
                            <label className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold cursor-pointer transition flex items-center gap-1.5 shadow-xs">
                              <UploadCloud className="w-4 h-4" />
                              {isUploadingImage ? 'در حال بارگذاری...' : 'بارگذاری عکس پاسخ'}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                className="hidden"
                                disabled={isUploadingImage}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUploadAnswerImage(currentQ.id, file);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>

                          {/* Previews of uploaded images */}
                          {selectedAnswers[currentQ.id]?.media &&
                            selectedAnswers[currentQ.id].media!.length > 0 && (
                              <div className="flex flex-wrap gap-3 pt-1">
                                {selectedAnswers[currentQ.id].media!.map((img: any) => (
                                  <div
                                    key={img.id}
                                    className="relative group rounded-xl overflow-hidden border border-purple-300 bg-white shadow-xs"
                                  >
                                    <a href={img.url} target="_blank" rel="noopener noreferrer">
                                      <img
                                        src={img.url}
                                        alt={img.originalName || 'پاسخ دانش‌آموز'}
                                        className="h-28 w-28 object-cover hover:scale-105 transition"
                                      />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveAnswerImage(currentQ.id, img.id)}
                                      className="absolute top-1 left-1 bg-rose-600 text-white p-1 rounded-full shadow hover:bg-rose-700 transition"
                                      title="حذف تصویر"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          <span className="text-[11px] text-purple-700 block">
                            می‌توانید عکس دست‌نویس پاسخ خود را از برگه یا چرک‌نویس با دوربین/گوشی بارگذاری کنید.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Bottom Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                disabled={currentQuestionIndex === 0}
                onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1"
              >
                <ChevronRight className="w-4 h-4" />
                سوال قبلی
              </button>

              <button
                disabled={currentQuestionIndex >= (takingExam.questions?.length || 1) - 1}
                onClick={() => setCurrentQuestionIndex((prev) => Math.min((takingExam.questions?.length || 1) - 1, prev + 1))}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-sm"
              >
                سوال بعدی
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Result / Review Modal */}
      <Modal
        isOpen={!!selectedResultExamId}
        onClose={() => {
          setSelectedResultExamId(null);
          setResultData(null);
        }}
        title="کارنامه و بررسی آزمون"
      >
        <div className="space-y-4 text-xs">
          {loadingResult ? (
            <div className="p-8 text-center text-slate-400">در حال دریافت اطلاعات کارنامه...</div>
          ) : resultData?.status === 'PENDING_PUBLICATION' ? (
            <div className="p-6 bg-amber-50 rounded-2xl border border-amber-200 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
              <h4 className="font-bold text-amber-900 text-sm">نتایج هنوز منتشر نشده است</h4>
              <p className="text-amber-700">{resultData.message}</p>
            </div>
          ) : resultData ? (
            <div className="space-y-4">
              {/* Score card */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-brand-50 rounded-xl border border-brand-200 text-center">
                  <span className="text-[11px] text-brand-700">نمره کسب‌شده</span>
                  <p className="text-lg font-bold text-brand-900 mt-0.5">
                    {resultData.totalScore} / {resultData.maxScore}
                  </p>
                </div>
                <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-center">
                  <span className="text-[11px] text-purple-700">درصد نهایی</span>
                  <p className="text-lg font-bold text-purple-900 mt-0.5">
                    {resultData.percentage?.toFixed(1)}٪
                  </p>
                </div>
                <div
                  className={`p-3 rounded-xl border text-center ${
                    resultData.isPassed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <span className="text-[11px] block">وضعیت نتیجه</span>
                  <p className="text-lg font-bold mt-0.5">
                    {resultData.isPassed ? 'قبول' : 'مردود'}
                  </p>
                </div>
              </div>

              {/* Questions Review */}
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                <h4 className="font-bold text-slate-800 text-sm">مرور سوالات و بازخورد تصحیح</h4>
                {resultData.questions?.map((q: any, idx: number) => {
                  const snap = q.snapshot || {};
                  const studentAns = resultData.attempt?.answers?.find((a: any) => a.examQuestionId === q.id);

                  return (
                    <div key={q.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          سوال {idx + 1}: {snap.title}
                        </span>
                        <span className="font-bold text-slate-600">
                          نمره: {studentAns?.score ?? 0} از {q.score}
                        </span>
                      </div>
                      <MathRenderer content={snap.content} as="p" className="text-slate-700" />

                      {/* Question Body Images */}
                      {snap.media?.filter((m: any) => m.purpose === 'QUESTION_BODY' || !m.purpose).length > 0 && (
                        <div className="flex flex-wrap gap-2 my-1">
                          {snap.media
                            .filter((m: any) => m.purpose === 'QUESTION_BODY' || !m.purpose)
                            .map((img: any) => (
                              <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={img.url}
                                  alt="تصویر سوال"
                                  className="max-h-32 rounded-lg border border-slate-200 object-contain bg-white"
                                />
                              </a>
                            ))}
                        </div>
                      )}

                      {/* Display options with correct indicator if MCQ */}
                      {snap.options && (
                        <div className="space-y-1.5 pt-1">
                          {snap.options.map((opt: any) => {
                            const isChosen = studentAns?.selectedOptionIds?.includes(opt.id);
                            const isCorrect = opt.isCorrect;

                            return (
                              <div
                                key={opt.id}
                                className={`p-2 rounded-lg text-xs flex flex-col gap-1.5 ${
                                  isCorrect
                                    ? 'bg-emerald-100 text-emerald-900 font-bold border border-emerald-300'
                                    : isChosen
                                    ? 'bg-rose-100 text-rose-900 border border-rose-300'
                                    : 'bg-white text-slate-600'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <MathRenderer content={opt.text} as="span" />
                                  <span className="text-[10px]">
                                    {isCorrect && '✅ گزینه صحیح'}
                                    {isChosen && !isCorrect && '❌ انتخاب شما'}
                                  </span>
                                </div>
                                {opt.media && opt.media.length > 0 && (
                                  <div className="flex flex-wrap gap-2 mt-1">
                                    {opt.media.map((img: any) => (
                                      <img
                                        key={img.id}
                                        src={img.url}
                                        alt="تصویر گزینه"
                                        className="max-h-20 rounded border border-slate-200 object-contain bg-white"
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Subjective answer text & uploaded photos */}
                      {studentAns?.textAnswer && (
                        <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                          <span className="text-[11px] font-bold text-slate-500 block">پاسخ متنی شما:</span>
                          <p className="text-slate-800 mt-0.5">{studentAns.textAnswer}</p>
                        </div>
                      )}

                      {studentAns?.mediaAttachments?.filter((m: any) => m.purpose === 'STUDENT_ANSWER').length > 0 && (
                        <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-500 block">تصاویر پاسخ دست‌نویس شما:</span>
                          <div className="flex flex-wrap gap-2">
                            {studentAns.mediaAttachments
                              .filter((m: any) => m.purpose === 'STUDENT_ANSWER')
                              .map((att: any) => (
                                <a key={att.id} href={att.media?.url} target="_blank" rel="noopener noreferrer">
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

                      {/* Teacher feedback text and images */}
                      {studentAns?.teacherFeedback && (
                        <div className="p-2.5 bg-purple-50 rounded-lg border border-purple-200 text-purple-900">
                          <span className="text-[11px] font-bold block">بازخورد دبیر:</span>
                          <MathRenderer content={studentAns.teacherFeedback} as="p" className="mt-0.5" />
                        </div>
                      )}

                      {studentAns?.mediaAttachments?.filter((m: any) => m.purpose === 'TEACHER_FEEDBACK').length > 0 && (
                        <div className="p-2.5 bg-purple-50 rounded-lg border border-purple-200 space-y-1.5">
                          <span className="text-[11px] font-bold text-purple-900 block">تصاویر تصحیح و بازخورد دبیر:</span>
                          <div className="flex flex-wrap gap-2">
                            {studentAns.mediaAttachments
                              .filter((m: any) => m.purpose === 'TEACHER_FEEDBACK')
                              .map((att: any) => (
                                <a key={att.id} href={att.media?.url} target="_blank" rel="noopener noreferrer">
                                  <img
                                    src={att.media?.url}
                                    alt="تصویر بازخورد دبیر"
                                    className="h-20 w-20 object-cover rounded-lg border border-purple-300 hover:opacity-90 transition"
                                  />
                                </a>
                              ))}
                          </div>
                        </div>
                      )}

                      {/* Question Explanation & Explanation Images */}
                      {(snap.explanation || snap.media?.some((m: any) => m.purpose === 'QUESTION_EXPLANATION')) && (
                        <div className="p-2.5 bg-blue-50 rounded-lg border border-blue-200 text-blue-900 space-y-2">
                          <span className="text-[11px] font-bold block">پاسخ‌نامه تشریحی و راهنمای حل:</span>
                          {snap.explanation && <MathRenderer content={snap.explanation} as="p" className="mt-0.5" />}
                          {snap.media?.filter((m: any) => m.purpose === 'QUESTION_EXPLANATION').length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {snap.media
                                .filter((m: any) => m.purpose === 'QUESTION_EXPLANATION')
                                .map((img: any) => (
                                  <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer">
                                    <img
                                      src={img.url}
                                      alt="تصویر پاسخ‌نامه تشریحی"
                                      className="max-h-36 rounded-lg border border-blue-300 object-contain bg-white"
                                    />
                                  </a>
                                ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        variant={confirmConfig.variant || 'primary'}
        confirmText="تأیید و ارسال نهایی"
        cancelText="انصراف و بازگشت به آزمون"
        onConfirm={() => {
          confirmConfig.onConfirm();
          setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
