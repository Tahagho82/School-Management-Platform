'use client';

import React from 'react';
import {
  Calendar,
  Clock,
  UserCheck,
  GraduationCap,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Layers,
  BookOpen,
  Award,
} from 'lucide-react';

export function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
      {/* Glow Effect behind mockup */}
      <div className="absolute -inset-1.5 bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 rounded-3xl blur-xl opacity-25 group-hover:opacity-40 transition duration-1000"></div>

      {/* Main Container Mockup */}
      <div className="relative bg-white rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden text-slate-800 text-xs">
        {/* Fake Browser Title Bar */}
        <div className="bg-slate-100/90 border-b border-slate-200 px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-400"></div>
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-400"></div>
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400"></div>
          </div>
          <div className="bg-white px-2.5 sm:px-4 py-0.5 sm:py-1 rounded-full border border-slate-200 text-[10px] sm:text-[11px] font-mono text-slate-500 shadow-2xs truncate max-w-[120px] xs:max-w-[180px] sm:max-w-none">
            https://dana.school/dashboard/overview
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-bold text-slate-600 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>آنلاین</span>
          </div>
        </div>

        {/* Mockup Dashboard Content */}
        <div className="p-3 sm:p-5 space-y-3 sm:space-y-4 bg-slate-50/50">
          {/* Header Strip inside Mockup */}
          <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 font-bold">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-xs leading-none">
                  میز کار هوشمند آموزشی
                </h4>
                <p className="text-[10px] text-slate-400 mt-1">دبیرستان نمونه البرز • سال تحصیلی ۱۴۰۴-۱۴۰۵</p>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-[10px] rounded-lg border border-emerald-200">
              مدیر مدرسه
            </span>
          </div>

          {/* Mini 3 KPIs */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            <div className="bg-white p-2 sm:p-3 rounded-2xl border border-slate-200/70 shadow-2xs text-center">
              <span className="text-[9px] sm:text-[10px] text-slate-400 block font-semibold">نرخ حضور</span>
              <span className="text-sm sm:text-base font-black text-emerald-600 block mt-0.5">۹۴.۲٪</span>
              <span className="text-[8px] sm:text-[9px] text-emerald-700 bg-emerald-50 px-1 sm:px-1.5 py-0.5 rounded-md inline-block mt-0.5">
                +۲.۴٪
              </span>
            </div>

            <div className="bg-white p-2 sm:p-3 rounded-2xl border border-slate-200/70 shadow-2xs text-center">
              <span className="text-[9px] sm:text-[10px] text-slate-400 block font-semibold">معدل کل</span>
              <span className="text-sm sm:text-base font-black text-brand-600 block mt-0.5">۱۷.۸۵</span>
              <span className="text-[8px] sm:text-[9px] text-slate-400 block mt-0.5">از ۲۰</span>
            </div>

            <div className="bg-white p-2 sm:p-3 rounded-2xl border border-slate-200/70 shadow-2xs text-center">
              <span className="text-[9px] sm:text-[10px] text-slate-400 block font-semibold">تکالیف</span>
              <span className="text-sm sm:text-base font-black text-indigo-600 block mt-0.5">۸۸٪</span>
              <span className="text-[8px] sm:text-[9px] text-indigo-700 bg-indigo-50 px-1 sm:px-1.5 py-0.5 rounded-md inline-block mt-0.5">
                تحویل‌شده
              </span>
            </div>
          </div>

          {/* 2-Column Split: Timetable & Student 360 Mini Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Timetable / Sessions Today */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-brand-600" />
                  برنامه کلاسی امروز (شنبه)
                </span>
                <span className="text-[10px] text-slate-400">۳ جلسه</span>
              </div>

              <div className="space-y-1.5">
                <div className="p-2 rounded-xl bg-blue-50/70 border border-blue-200/60 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-blue-900 text-[11px]">ریاضیات تخصصی</div>
                    <div className="text-[10px] text-blue-600">پایه دهم الف • استاد افشار</div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-blue-800 bg-white px-1.5 py-0.5 rounded-md shadow-2xs">
                    ۰۸:۰۰ - ۰۹:۳۰
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-amber-50/70 border border-amber-200/60 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-amber-900 text-[11px]">فیزیک و آزمایشگاه</div>
                    <div className="text-[10px] text-amber-700">پایه دهم الف • آزمایشگاه ۱</div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-amber-800 bg-white px-1.5 py-0.5 rounded-md shadow-2xs">
                    ۱۰:۰۰ - ۱۱:۳۰
                  </span>
                </div>
              </div>
            </div>

            {/* Student 360 Capsule */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  پرونده ۳۶۰° دانش‌آموز
                </span>
                <span className="text-[9px] bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded-md font-bold">
                  جامع
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-xs">
                    آ
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 text-[11px]">آرمان امیدی</div>
                    <div className="text-[10px] text-slate-400">رشته ریاضی • پایه دهم</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px] pt-1 border-t border-slate-200/50">
                  <div className="text-slate-500">
                    ساعات مطالعه: <strong className="text-slate-800">۲۸ ساعت</strong>
                  </div>
                  <div className="text-slate-500">
                    وضعیت حضور: <strong className="text-emerald-700">۱۰۰٪ حاضر</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Live Attendance Strip */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-2.5 sm:p-3 text-white flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-200 shrink-0" />
              <span className="text-[10px] sm:text-[11px] font-bold">
                حضور جلسه جاری: ۲۸ حاضر • ۱ غایب
              </span>
            </div>
            <span className="text-[9px] sm:text-[10px] bg-white/20 px-2 py-0.5 rounded-md font-mono shrink-0">
              ثبت‌شده بلادرنگ
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
