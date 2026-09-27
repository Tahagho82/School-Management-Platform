'use client';

import React from 'react';
import {
  Clock,
  UserCheck,
  GraduationCap,
  Sparkles,
} from 'lucide-react';

export function HeroMockup() {
  return (
    <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
      {/* Glow Effect behind mockup */}
      <div className="absolute -inset-1.5 bg-gradient-to-r from-brand-700 via-brand-600 to-[#7FA68F] rounded-3xl blur-xl opacity-20 group-hover:opacity-35 transition duration-1000"></div>

      {/* Main Container Mockup */}
      <div className="relative bg-white rounded-3xl border border-[#DDE4DC] shadow-nature-lg overflow-hidden text-[#26332C] text-xs">
        {/* Fake Browser Title Bar */}
        <div className="bg-[#FAFBF7] border-b border-[#DDE4DC] px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#B85C5C]/80"></div>
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#C89B52]/80"></div>
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#4F8A63]/80"></div>
          </div>
          <div className="bg-white px-2.5 sm:px-4 py-0.5 sm:py-1 rounded-full border border-[#DDE4DC] text-[10px] sm:text-[11px] font-mono text-[#7C877F] shadow-2xs truncate max-w-[120px] xs:max-w-[180px] sm:max-w-none">
            https://dana.school/dashboard/overview
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-bold text-[#46534B] shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#4F8A63] animate-pulse"></span>
            <span>آنلاین</span>
          </div>
        </div>

        {/* Mockup Dashboard Content */}
        <div className="p-3 sm:p-5 space-y-3 sm:space-y-4 bg-[#FAFBF7]">
          {/* Header Strip inside Mockup */}
          <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-[#DDE4DC] shadow-nature-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-700 font-bold">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-[#26332C] text-xs leading-none">
                  میز کار هوشمند آموزشی
                </h4>
                <p className="text-[10px] text-[#7C877F] mt-1">دبیرستان نمونه البرز • سال تحصیلی ۱۴۰۴-۱۴۰۵</p>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-[#F0F7F2] text-[#2C533A] font-bold text-[10px] rounded-lg border border-[#C5D9CC]">
              مدیر مدرسه
            </span>
          </div>

          {/* Mini 3 KPIs */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
            <div className="bg-white p-2 sm:p-3 rounded-2xl border border-[#DDE4DC] shadow-nature-sm text-center">
              <span className="text-[9px] sm:text-[10px] text-[#7C877F] block font-semibold">نرخ حضور</span>
              <span className="text-sm sm:text-base font-black text-[#2C533A] block mt-0.5">۹۴.۲٪</span>
              <span className="text-[8px] sm:text-[9px] text-[#2C533A] bg-[#F0F7F2] px-1 sm:px-1.5 py-0.5 rounded-md inline-block mt-0.5 font-bold">
                +۲.۴٪
              </span>
            </div>

            <div className="bg-white p-2 sm:p-3 rounded-2xl border border-[#DDE4DC] shadow-nature-sm text-center">
              <span className="text-[9px] sm:text-[10px] text-[#7C877F] block font-semibold">معدل کل</span>
              <span className="text-sm sm:text-base font-black text-brand-700 block mt-0.5">۱۷.۸۵</span>
              <span className="text-[8px] sm:text-[9px] text-[#7C877F] block mt-0.5">از ۲۰</span>
            </div>

            <div className="bg-white p-2 sm:p-3 rounded-2xl border border-[#DDE4DC] shadow-nature-sm text-center">
              <span className="text-[9px] sm:text-[10px] text-[#7C877F] block font-semibold">تکالیف</span>
              <span className="text-sm sm:text-base font-black text-[#856128] block mt-0.5">۸۸٪</span>
              <span className="text-[8px] sm:text-[9px] text-[#856128] bg-[#FDF8ED] px-1 sm:px-1.5 py-0.5 rounded-md inline-block mt-0.5 font-bold">
                تحویل‌شده
              </span>
            </div>
          </div>

          {/* 2-Column Split: Timetable & Student 360 Mini Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Timetable / Sessions Today */}
            <div className="bg-white p-3.5 rounded-2xl border border-[#DDE4DC] shadow-nature-sm space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#26332C]">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-brand-600" />
                  برنامه کلاسی امروز (شنبه)
                </span>
                <span className="text-[10px] text-[#7C877F]">۳ جلسه</span>
              </div>

              <div className="space-y-1.5">
                <div className="p-2 rounded-xl bg-[#F0F7F2] border border-[#C5D9CC] flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[#2C533A] text-[11px]">ریاضیات تخصصی</div>
                    <div className="text-[10px] text-[#3D704E]">پایه دهم الف • استاد افشار</div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#2C533A] bg-white px-1.5 py-0.5 rounded-md shadow-2xs">
                    ۰۸:۰۰ - ۰۹:۳۰
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-[#FDF8ED] border border-[#F0E4C8] flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[#856128] text-[11px]">فیزیک و آزمایشگاه</div>
                    <div className="text-[10px] text-[#A97E3B]">پایه دهم الف • آزمایشگاه ۱</div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#856128] bg-white px-1.5 py-0.5 rounded-md shadow-2xs">
                    ۱۰:۰۰ - ۱۱:۳۰
                  </span>
                </div>
              </div>
            </div>

            {/* Student 360 Capsule */}
            <div className="bg-white p-3.5 rounded-2xl border border-[#DDE4DC] shadow-nature-sm space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#26332C]">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                  پرونده ۳۶۰° دانش‌آموز
                </span>
                <span className="text-[9px] bg-brand-50 text-brand-700 px-1.5 py-0.5 rounded-md font-bold">
                  جامع
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FAFBF7] border border-[#DDE4DC] space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-brand-700 text-white font-bold flex items-center justify-center text-xs">
                    آ
                  </div>
                  <div>
                    <div className="font-bold text-[#26332C] text-[11px]">آرمان امیدی</div>
                    <div className="text-[10px] text-[#7C877F]">رشته ریاضی • پایه دهم</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px] pt-1 border-t border-[#DDE4DC]/60">
                  <div className="text-[#46534B]">
                    ساعات مطالعه: <strong className="text-[#26332C]">۲۸ ساعت</strong>
                  </div>
                  <div className="text-[#46534B]">
                    وضعیت حضور: <strong className="text-[#2C533A]">۱۰۰٪ حاضر</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Live Attendance Strip */}
          <div className="bg-gradient-to-r from-brand-700 to-brand-600 rounded-2xl p-2.5 sm:p-3 text-white flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#C5D9CC] shrink-0" />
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
