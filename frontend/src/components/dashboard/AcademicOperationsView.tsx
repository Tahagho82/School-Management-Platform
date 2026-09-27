'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { AcademicYear, Term, Grade, Major } from '../../types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { PersianDatePicker } from '../ui/PersianDatePicker';
import { formatDate } from '../../lib/utils';
import {
  CalendarDays,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  GraduationCap,
  Layers,
  Sparkles,
  BookOpen,
  ArrowUpDown,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export function AcademicOperationsView() {
  const [subTab, setSubTab] = useState<'years' | 'grades' | 'majors'>('years');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // Academic Years state
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [selectedYear, setSelectedYear] = useState<AcademicYear | null>(null);
  const [terms, setTerms] = useState<Term[]>([]);
  const [loadingTerms, setLoadingTerms] = useState(false);

  // Grades & Majors state
  const [grades, setGrades] = useState<Grade[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);

  // Modals state
  const [isYearModalOpen, setIsYearModalOpen] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [yearForm, setYearForm] = useState({
    title: '',
    code: '',
    startDate: '',
    endDate: '',
    status: 'PLANNED' as any,
    isCurrent: false,
  });

  const [isTermModalOpen, setIsTermModalOpen] = useState(false);
  const [editingTerm, setEditingTerm] = useState<Term | null>(null);
  const [termForm, setTermForm] = useState({
    title: '',
    code: '',
    startDate: '',
    endDate: '',
    status: 'PLANNED' as any,
    isCurrent: false,
  });

  const [isGradeModalOpen, setIsGradeModalOpen] = useState(false);
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null);
  const [gradeForm, setGradeForm] = useState({
    name: '',
    code: '',
    orderIndex: 10,
    description: '',
  });

  const [isMajorModalOpen, setIsMajorModalOpen] = useState(false);
  const [editingMajor, setEditingMajor] = useState<Major | null>(null);
  const [majorForm, setMajorForm] = useState({
    name: '',
    code: '',
    description: '',
  });

  // Confirm Dialog state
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

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [yearsRes, gradesRes, majorsRes] = await Promise.all([
        api.get<any>('/academic-years?limit=100'),
        api.get<any>('/grades?limit=100'),
        api.get<any>('/majors?limit=100'),
      ]);

      const loadedYears = yearsRes?.data || [];
      setAcademicYears(loadedYears);
      setGrades(gradesRes?.data || []);
      setMajors(majorsRes?.data || []);

      const active = loadedYears.find((y: AcademicYear) => y.isCurrent || y.status === 'ACTIVE');
      if (active) {
        setSelectedYear(active);
        loadTermsForYear(active.id);
      } else if (loadedYears.length > 0) {
        setSelectedYear(loadedYears[0]);
        loadTermsForYear(loadedYears[0].id);
      }
    } catch (err: any) {
      toast.error(err.message || 'خطا در دریافت اطلاعات ساختار آموزشی');
    } finally {
      setLoading(false);
    }
  };

  const loadTermsForYear = async (yearId: string) => {
    try {
      setLoadingTerms(true);
      const data = await api.get<Term[]>(`/academic-years/${yearId}/terms`);
      setTerms(data || []);
    } catch (err: any) {
      toast.error(err.message || 'خطا در بارگذاری ترم‌ها');
    } finally {
      setLoadingTerms(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // --- Academic Year Handlers ---
  const handleSaveYear = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingYear) {
        await api.patch(`/academic-years/${editingYear.id}`, yearForm);
        toast.success('سال تحصیلی با موفقیت ویرایش شد');
      } else {
        await api.post('/academic-years', yearForm);
        toast.success('سال تحصیلی جدید با موفقیت ایجاد شد');
      }
      setIsYearModalOpen(false);
      loadAllData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ذخیره سال تحصیلی');
    }
  };

  const handleActivateYear = (year: AcademicYear) => {
    setConfirmConfig({
      isOpen: true,
      title: 'فعال‌سازی سال تحصیلی جاری',
      message: `آیا از فعال‌سازی «${year.title}» به عنوان سال تحصیلی جاری مدرسه اطمینان دارید؟ با این کار سال‌های دیگر به وضعیت غیرفعال منتقل خواهند شد و سوابق تاریخی حفظ می‌شود.`,
      variant: 'primary',
      onConfirm: async () => {
        try {
          await api.patch(`/academic-years/${year.id}/activate`, {});
          toast.success(`سال تحصیلی «${year.title}» با موفقیت فعال شد`);
          loadAllData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در فعال‌سازی سال تحصیلی');
        }
      },
    });
  };

  const handleDeleteYear = (year: AcademicYear) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف سال تحصیلی',
      message: `آیا از حذف سال تحصیلی «${year.title}» اطمینان دارید؟`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/academic-years/${year.id}`);
          toast.success('سال تحصیلی با موفقیت حذف شد');
          loadAllData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف سال تحصیلی');
        }
      },
    });
  };

  // --- Term Handlers ---
  const handleSaveTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedYear) return;
    try {
      if (editingTerm) {
        await api.patch(`/academic-years/${selectedYear.id}/terms/${editingTerm.id}`, termForm);
        toast.success('ترم تحصیلی با موفقیت ویرایش شد');
      } else {
        await api.post(`/academic-years/${selectedYear.id}/terms`, termForm);
        toast.success('ترم تحصیلی جدید با موفقیت ایجاد شد');
      }
      setIsTermModalOpen(false);
      loadTermsForYear(selectedYear.id);
    } catch (err: any) {
      toast.error(err.message || 'خطا در ذخیره ترم');
    }
  };

  const handleDeleteTerm = (term: Term) => {
    if (!selectedYear) return;
    setConfirmConfig({
      isOpen: true,
      title: 'حذف ترم تحصیلی',
      message: `آیا از حذف ترم «${term.title}» اطمینان دارید؟`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/academic-years/${selectedYear.id}/terms/${term.id}`);
          toast.success('ترم با موفقیت حذف شد');
          loadTermsForYear(selectedYear.id);
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف ترم');
        }
      },
    });
  };

  // --- Grade Handlers ---
  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingGrade) {
        await api.patch(`/grades/${editingGrade.id}`, gradeForm);
        toast.success('پایه تحصیلی با موفقیت ویرایش شد');
      } else {
        await api.post('/grades', gradeForm);
        toast.success('پایه تحصیلی جدید با موفقیت ثبت شد');
      }
      setIsGradeModalOpen(false);
      loadAllData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ذخیره پایه');
    }
  };

  const handleDeleteGrade = (grade: Grade) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف پایه تحصیلی',
      message: `آیا از حذف «${grade.name}» اطمینان دارید؟`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/grades/${grade.id}`);
          toast.success('پایه تحصیلی با موفقیت حذف شد');
          loadAllData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف پایه');
        }
      },
    });
  };

  // --- Major Handlers ---
  const handleSaveMajor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMajor) {
        await api.patch(`/majors/${editingMajor.id}`, majorForm);
        toast.success('رشته تحصیلی با موفقیت ویرایش شد');
      } else {
        await api.post('/majors', majorForm);
        toast.success('رشته تحصیلی جدید با موفقیت ثبت شد');
      }
      setIsMajorModalOpen(false);
      loadAllData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ذخیره رشته');
    }
  };

  const handleDeleteMajor = (major: Major) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف رشته تحصیلی',
      message: `آیا از حذف رشته «${major.name}» اطمینان دارید؟`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/majors/${major.id}`);
          toast.success('رشته با موفقیت حذف شد');
          loadAllData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف رشته');
        }
      },
    });
  };

  const activeYear = academicYears.find((y) => y.isCurrent || y.status === 'ACTIVE');

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#182C23] via-[#244234] to-[#182C23] border border-[#263D32] rounded-2xl p-5 sm:p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-semibold backdrop-blur-sm">
              عملیات آموزشی ۲.۰
            </span>
            {activeYear && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 text-xs font-medium border border-emerald-400/30 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                سال جاری: {activeYear.title} ({activeYear.code})
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            مدیریت ساختار آموزشی، سال‌های تحصیلی و دوره‌ها
          </h2>
          <p className="text-[#C5D9CC] text-xs sm:text-sm mt-1">
            پیکربندی یکپارچه سال‌های تحصیلی، نیم‌سال‌ها، پایه‌ها و رشته‌های مدرسه با حفظ تاریخچه سوابق
          </p>
        </div>

        {/* Sub-tab Switcher */}
        <div className="flex bg-white/10 p-1 rounded-xl backdrop-blur-md self-start md:self-auto border border-white/10">
          <button
            onClick={() => setSubTab('years')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
              subTab === 'years'
                ? 'bg-white text-brand-900 shadow'
                : 'text-white/80 hover:text-white hover:bg-white/5'
            }`}
          >
            سال‌ها و نیم‌سال‌ها
          </button>
          <button
            onClick={() => setSubTab('grades')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
              subTab === 'grades'
                ? 'bg-white text-brand-900 shadow'
                : 'text-white/80 hover:text-white hover:bg-white/5'
            }`}
          >
            پایه‌ها ({grades.length})
          </button>
          <button
            onClick={() => setSubTab('majors')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
              subTab === 'majors'
                ? 'bg-white text-brand-900 shadow'
                : 'text-white/80 hover:text-white hover:bg-white/5'
            }`}
          >
            رشته‌ها ({majors.length})
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: ACADEMIC YEARS & TERMS */}
      {subTab === 'years' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-gray-900">
                فهرست سال‌های تحصیلی مدرسه
              </h3>
              <p className="text-xs sm:text-sm text-gray-500">
                تعریف دوره‌های زمانی و سازمان‌دهی کلاس‌ها و زمان‌بندی هفتگی
              </p>
            </div>
            <Button
              onClick={() => {
                setEditingYear(null);
                setYearForm({
                  title: '',
                  code: '',
                  startDate: '',
                  endDate: '',
                  status: 'PLANNED',
                  isCurrent: false,
                });
                setIsYearModalOpen(true);
              }}
              className="flex items-center gap-1.5 text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              تعریف سال تحصیلی جدید
            </Button>
          </div>

          {academicYears.length === 0 ? (
            <EmptyState
              title="هیچ سال تحصیلی ثبت نشده است"
              description="برای سازمان‌دهی کلاس‌ها و جداول هفتگی، ابتدا یک سال تحصیلی برای مدرسه تعریف کنید."
              actionText="تعریف اولین سال تحصیلی"
              onAction={() => {
                setEditingYear(null);
                setYearForm({
                  title: 'سال تحصیلی ۱۴۰۴-۱۴۰۵',
                  code: '1404-1405',
                  startDate: '',
                  endDate: '',
                  status: 'ACTIVE',
                  isCurrent: true,
                });
                setIsYearModalOpen(true);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Year list (left/col 1-2) */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs sm:text-sm min-w-[540px]">
                      <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                        <tr>
                          <th className="py-3 px-4 font-semibold">عنوان سال</th>
                          <th className="py-3 px-4 font-semibold">کد دوره</th>
                          <th className="py-3 px-4 font-semibold">وضعیت</th>
                          <th className="py-3 px-4 font-semibold">کلاس‌ها</th>
                          <th className="py-3 px-4 font-semibold text-center">عملیات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {academicYears.map((year) => {
                          const isSelected = selectedYear?.id === year.id;
                          return (
                            <tr
                              key={year.id}
                              onClick={() => {
                                setSelectedYear(year);
                                loadTermsForYear(year.id);
                              }}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? 'bg-brand-50/70 font-medium' : 'hover:bg-gray-50'
                              }`}
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <CalendarDays
                                    className={`w-4 h-4 ${
                                      year.isCurrent ? 'text-emerald-600' : 'text-gray-400'
                                    }`}
                                  />
                                  <div>
                                    <span className="font-bold text-gray-800">{year.title}</span>
                                    {year.startDate && (
                                      <p className="text-[11px] text-gray-500">
                                        {formatDate(year.startDate)} تا {formatDate(year.endDate)}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono text-gray-600">{year.code}</td>
                              <td className="py-3 px-4">
                                {year.isCurrent ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3" />
                                    سال فعال جاری
                                  </span>
                                ) : (
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                      year.status === 'CLOSED'
                                        ? 'bg-gray-100 text-gray-700'
                                        : year.status === 'PLANNED'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-brand-100 text-brand-800'
                                    }`}
                                  >
                                    {year.status === 'CLOSED'
                                      ? 'بسته شده'
                                      : year.status === 'PLANNED'
                                      ? 'برنامه‌ریزی‌شده'
                                      : year.status === 'ARCHIVED'
                                      ? 'آرشیوشده'
                                      : 'فعال'}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-gray-600">
                                {year._count?.classes || 0} کلاس
                              </td>
                              <td className="py-3 px-4 text-center">
                                <div
                                  className="flex items-center justify-center gap-1.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {!year.isCurrent && (
                                    <button
                                      onClick={() => handleActivateYear(year)}
                                      title="فعال‌سازی به عنوان سال جاری"
                                      className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                    >
                                      <CheckCircle2 className="w-4 h-4" />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {
                                      setEditingYear(year);
                                      setYearForm({
                                        title: year.title,
                                        code: year.code,
                                        startDate: year.startDate ? year.startDate.slice(0, 10) : '',
                                        endDate: year.endDate ? year.endDate.slice(0, 10) : '',
                                        status: year.status,
                                        isCurrent: year.isCurrent,
                                      });
                                      setIsYearModalOpen(true);
                                    }}
                                    title="ویرایش"
                                    className="p-1.5 text-gray-500 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteYear(year)}
                                    title="حذف"
                                    className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Selected Year's Terms (Right/col 3) */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">
                      ترم‌ها و نیم‌سال‌های تحصیلی
                    </h4>
                    <p className="text-xs text-gray-500">
                      {selectedYear ? selectedYear.title : 'یک سال تحصیلی را انتخاب کنید'}
                    </p>
                  </div>
                  {selectedYear && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditingTerm(null);
                        setTermForm({
                          title: '',
                          code: `TERM-${terms.length + 1}`,
                          startDate: '',
                          endDate: '',
                          status: 'ACTIVE',
                          isCurrent: terms.length === 0,
                        });
                        setIsTermModalOpen(true);
                      }}
                      className="text-xs flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      افزودن نیم‌سال
                    </Button>
                  )}
                </div>

                {loadingTerms ? (
                  <div className="py-6 text-center text-xs text-gray-400">
                    در حال دریافت نیم‌سال‌ها...
                  </div>
                ) : terms.length === 0 ? (
                  <div className="py-8 text-center text-xs text-gray-500 space-y-2">
                    <Clock className="w-8 h-8 text-gray-300 mx-auto" />
                    <p>هیچ نیم‌سالی برای این دوره ثبت نشده است.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {terms.map((term) => (
                      <div
                        key={term.id}
                        className="p-3 rounded-lg border border-gray-100 bg-gray-50/70 hover:bg-gray-50 transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-gray-800">{term.title}</span>
                            {term.isCurrent && (
                              <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                                نیم‌سال جاری
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono text-gray-500">{term.code}</span>
                            {term.startDate && (
                              <span className="text-[11px] text-gray-500">
                                ({formatDate(term.startDate)} تا {formatDate(term.endDate)})
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingTerm(term);
                              setTermForm({
                                title: term.title,
                                code: term.code,
                                startDate: term.startDate ? term.startDate.slice(0, 10) : '',
                                endDate: term.endDate ? term.endDate.slice(0, 10) : '',
                                status: term.status,
                                isCurrent: term.isCurrent,
                              });
                              setIsTermModalOpen(true);
                            }}
                            className="p-1 text-gray-400 hover:text-brand-700 rounded"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteTerm(term)}
                            className="p-1 text-gray-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: GRADES */}
      {subTab === 'grades' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-gray-900">پایه‌های تحصیلی مدرسه</h3>
              <p className="text-xs sm:text-sm text-gray-500">
                تعریف و ترتیب پایه‌ها (مانند دهم، یازدهم، دوازدهم) برای سازمان‌دهی کلاس‌ها
              </p>
            </div>
            <Button
              onClick={() => {
                setEditingGrade(null);
                setGradeForm({
                  name: '',
                  code: `G${grades.length + 7}`,
                  orderIndex: (grades.length + 7) * 10,
                  description: '',
                });
                setIsGradeModalOpen(true);
              }}
              className="flex items-center gap-1.5 text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              تعریف پایه تحصیلی جدید
            </Button>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm min-w-[500px]">
                <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">ترتیب</th>
                    <th className="py-3 px-4 font-semibold">نام پایه</th>
                    <th className="py-3 px-4 font-semibold">کد سیستم</th>
                    <th className="py-3 px-4 font-semibold">توضیحات</th>
                    <th className="py-3 px-4 font-semibold">کلاس‌های مرتبط</th>
                    <th className="py-3 px-4 font-semibold text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {grades.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400">
                        هیچ پایه‌ای تعریف نشده است.
                      </td>
                    </tr>
                  ) : (
                    grades.map((grade) => (
                      <tr key={grade.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-brand-700">
                          {grade.orderIndex}
                        </td>
                        <td className="py-3 px-4 font-medium text-gray-900">{grade.name}</td>
                        <td className="py-3 px-4 font-mono text-gray-600">{grade.code}</td>
                        <td className="py-3 px-4 text-gray-500">{grade.description || '—'}</td>
                        <td className="py-3 px-4 text-gray-600">
                          {grade._count?.classes || 0} کلاس
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => {
                                setEditingGrade(grade);
                                setGradeForm({
                                  name: grade.name,
                                  code: grade.code,
                                  orderIndex: grade.orderIndex,
                                  description: grade.description || '',
                                });
                                setIsGradeModalOpen(true);
                              }}
                              className="p-1.5 text-gray-500 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteGrade(grade)}
                              className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: MAJORS */}
      {subTab === 'majors' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-gray-900">رشته‌های تحصیلی مدرسه</h3>
              <p className="text-xs sm:text-sm text-gray-500">
                مدیریت رشته‌های فعال مدرسه (مانند تجربی، ریاضی، انسانی، فنی و حرفه‌ای)
              </p>
            </div>
            <Button
              onClick={() => {
                setEditingMajor(null);
                setMajorForm({
                  name: '',
                  code: '',
                  description: '',
                });
                setIsMajorModalOpen(true);
              }}
              className="flex items-center gap-1.5 text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              تعریف رشته تحصیلی جدید
            </Button>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm min-w-[500px]">
                <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold">نام رشته</th>
                    <th className="py-3 px-4 font-semibold">کد سیستم</th>
                    <th className="py-3 px-4 font-semibold">توضیحات</th>
                    <th className="py-3 px-4 font-semibold">کلاس‌های مرتبط</th>
                    <th className="py-3 px-4 font-semibold text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {majors.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">
                        هیچ رشته‌ای تعریف نشده است.
                      </td>
                    </tr>
                  ) : (
                    majors.map((major) => (
                      <tr key={major.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4 font-medium text-gray-900">{major.name}</td>
                        <td className="py-3 px-4 font-mono text-gray-600">{major.code}</td>
                        <td className="py-3 px-4 text-gray-500">{major.description || '—'}</td>
                        <td className="py-3 px-4 text-gray-600">
                          {major._count?.classes || 0} کلاس
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => {
                                setEditingMajor(major);
                                setMajorForm({
                                  name: major.name,
                                  code: major.code,
                                  description: major.description || '',
                                });
                                setIsMajorModalOpen(true);
                              }}
                              className="p-1.5 text-gray-500 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteMajor(major)}
                              className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- MODALS --- */}

      {/* 1. Academic Year Modal */}
      <Modal
        isOpen={isYearModalOpen}
        onClose={() => setIsYearModalOpen(false)}
        title={editingYear ? 'ویرایش سال تحصیلی' : 'تعریف سال تحصیلی جدید'}
      >
        <form onSubmit={handleSaveYear} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              عنوان دوره / سال تحصیلی *
            </label>
            <input
              type="text"
              required
              value={yearForm.title}
              onChange={(e) => setYearForm({ ...yearForm, title: e.target.value })}
              placeholder="مثال: سال تحصیلی ۱۴۰۴-۱۴۰۵"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">کد یکتا *</label>
              <input
                type="text"
                required
                value={yearForm.code}
                onChange={(e) => setYearForm({ ...yearForm, code: e.target.value })}
                placeholder="مثال: 1404-1405"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">وضعیت دوره</label>
              <select
                value={yearForm.status}
                onChange={(e) => setYearForm({ ...yearForm, status: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="PLANNED">برنامه‌ریزی‌شده (پیش‌نویس)</option>
                <option value="ACTIVE">فعال</option>
                <option value="CLOSED">بسته شده</option>
                <option value="ARCHIVED">آرشیوشده</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PersianDatePicker
              label="تاریخ شروع سال تحصیلی (شمسی)"
              value={yearForm.startDate}
              onChange={(val) => setYearForm({ ...yearForm, startDate: val })}
              placeholder="مثال: ۱۴۰۵/۰۷/۰۱"
            />
            <PersianDatePicker
              label="تاریخ پایان سال تحصیلی (شمسی)"
              value={yearForm.endDate}
              onChange={(val) => setYearForm({ ...yearForm, endDate: val })}
              placeholder="مثال: ۱۴۰۶/۰۳/۳۱"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsYearModalOpen(false)}>
              انصراف
            </Button>
            <Button type="submit">ذخیره سال تحصیلی</Button>
          </div>
        </form>
      </Modal>

      {/* 2. Term Modal */}
      <Modal
        isOpen={isTermModalOpen}
        onClose={() => setIsTermModalOpen(false)}
        title={editingTerm ? 'ویرایش نیم‌سال تحصیلی' : 'تعریف نیم‌سال جدید'}
      >
        <form onSubmit={handleSaveTerm} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">عنوان ترم *</label>
            <input
              type="text"
              required
              value={termForm.title}
              onChange={(e) => setTermForm({ ...termForm, title: e.target.value })}
              placeholder="مثال: نیم‌سال اول"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">کد ترم *</label>
              <input
                type="text"
                required
                value={termForm.code}
                onChange={(e) => setTermForm({ ...termForm, code: e.target.value })}
                placeholder="مثال: TERM-1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">وضعیت ترم</label>
              <select
                value={termForm.status}
                onChange={(e) => setTermForm({ ...termForm, status: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                <option value="PLANNED">برنامه‌ریزی‌شده</option>
                <option value="ACTIVE">فعال</option>
                <option value="CLOSED">بسته شده</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PersianDatePicker
              label="تاریخ شروع نیم‌سال (شمسی)"
              value={termForm.startDate}
              onChange={(val) => setTermForm({ ...termForm, startDate: val })}
              placeholder="مثال: ۱۴۰۵/۰۷/۰۱"
            />
            <PersianDatePicker
              label="تاریخ پایان نیم‌سال (شمسی)"
              value={termForm.endDate}
              onChange={(val) => setTermForm({ ...termForm, endDate: val })}
              placeholder="مثال: ۱۴۰۵/۱۱/۳۰"
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="termIsCurrent"
              checked={termForm.isCurrent}
              onChange={(e) => setTermForm({ ...termForm, isCurrent: e.target.checked })}
              className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="termIsCurrent" className="text-xs text-gray-700">
              تنظیم به عنوان نیم‌سال جاری
            </label>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsTermModalOpen(false)}>
              انصراف
            </Button>
            <Button type="submit">ذخیره نیم‌سال</Button>
          </div>
        </form>
      </Modal>

      {/* 3. Grade Modal */}
      <Modal
        isOpen={isGradeModalOpen}
        onClose={() => setIsGradeModalOpen(false)}
        title={editingGrade ? 'ویرایش پایه تحصیلی' : 'تعریف پایه تحصیلی جدید'}
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">نام پایه *</label>
            <input
              type="text"
              required
              value={gradeForm.name}
              onChange={(e) => setGradeForm({ ...gradeForm, name: e.target.value })}
              placeholder="مثال: پایه دهم"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">کد پایه *</label>
              <input
                type="text"
                required
                value={gradeForm.code}
                onChange={(e) => setGradeForm({ ...gradeForm, code: e.target.value })}
                placeholder="مثال: G10"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                ترتیب نمایش (عددی)
              </label>
              <input
                type="number"
                value={gradeForm.orderIndex}
                onChange={(e) =>
                  setGradeForm({ ...gradeForm, orderIndex: parseInt(e.target.value, 10) || 10 })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">توضیحات اختیاری</label>
            <textarea
              rows={2}
              value={gradeForm.description}
              onChange={(e) => setGradeForm({ ...gradeForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsGradeModalOpen(false)}>
              انصراف
            </Button>
            <Button type="submit">ذخیره پایه</Button>
          </div>
        </form>
      </Modal>

      {/* 4. Major Modal */}
      <Modal
        isOpen={isMajorModalOpen}
        onClose={() => setIsMajorModalOpen(false)}
        title={editingMajor ? 'ویرایش رشته تحصیلی' : 'تعریف رشته تحصیلی جدید'}
      >
        <form onSubmit={handleSaveMajor} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">نام رشته *</label>
            <input
              type="text"
              required
              value={majorForm.name}
              onChange={(e) => setMajorForm({ ...majorForm, name: e.target.value })}
              placeholder="مثال: علوم تجربی"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">کد یکتا *</label>
            <input
              type="text"
              required
              value={majorForm.code}
              onChange={(e) => setMajorForm({ ...majorForm, code: e.target.value })}
              placeholder="مثال: EXP"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">توضیحات اختیاری</label>
            <textarea
              rows={2}
              value={majorForm.description}
              onChange={(e) => setMajorForm({ ...majorForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsMajorModalOpen(false)}>
              انصراف
            </Button>
            <Button type="submit">ذخیره رشته</Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        variant={confirmConfig.variant}
        onConfirm={() => {
          confirmConfig.onConfirm();
          setConfirmConfig({ ...confirmConfig, isOpen: false });
        }}
        onClose={() => setConfirmConfig({ ...confirmConfig, isOpen: false })}
      />
    </div>
  );
}
