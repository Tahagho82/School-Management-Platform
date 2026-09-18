'use client';

import React from 'react';
import Link from 'next/link';
import { Header } from '../components/public/Header';
import { Footer } from '../components/public/Footer';
import { HeroMockup } from '../components/public/HeroMockup';
import {
  GraduationCap,
  Layers,
  BookOpen,
  CalendarDays,
  UserCheck,
  Users,
  ShieldCheck,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Calendar,
  FileCheck,
  HeartHandshake,
  School,
  Briefcase,
  User,
  Shield,
  Compass,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 selection:bg-brand-500 selection:text-white">
      {/* Header */}
      <Header />

      <main className="flex-1 space-y-24 md:space-y-32">
        {/* 1. HERO SECTION */}
        <section className="relative pt-12 md:pt-20 pb-8 overflow-hidden">
          {/* Subtle Ambient Background */}
          <div className="absolute top-0 right-1/2 translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-brand-100/50 to-transparent rounded-full blur-3xl -z-10 pointer-events-none"></div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Left/Main Text */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-right">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                  <span>سامانه مدیریت هوشمند مدارس دانا • نسخه ابری</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.25]">
                  مدیریت یکپارچه، هوشمند و منظم مدرسه،
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 mt-2">
                    در یک پلتفرم متمرکز و مدرن
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  سامانه جامع دانا برای هدایت فرآیندهای آموزشی، برنامه کلاسی هفتگی، حضور و غیاب،
                  آزمون و تکالیف، پرونده ۳۶۰ درجه دانش‌آموزان و ارتباط مستمر با اولیا؛ ویژه مدیران، معلمان،
                  مشاوران و خانواده‌های مدارس پیشرو.
                </p>

                {/* CTAs */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                  <Link
                    href="/login"
                    className="px-7 py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all shadow-md shadow-brand-500/25 flex items-center gap-2.5 group"
                  >
                    <span>ورود به سامانه</span>
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                  </Link>

                  <Link
                    href="/features"
                    className="px-6 py-3.5 bg-white hover:bg-slate-100 text-slate-800 font-bold rounded-2xl text-xs sm:text-sm transition-all border border-slate-200/80 shadow-2xs flex items-center gap-2"
                  >
                    <Layers className="w-4 h-4 text-brand-600" />
                    <span>آشنایی با تمام امکانات</span>
                  </Link>
                </div>

                {/* Micro trust indicators */}
                <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    پشتیبانی از ۷ نقش کاربری مدرسه
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    تفکیک کامل و امن داده‌های هر مدرسه
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    طراحی سریع، واکنش‌گرا و فارسی
                  </span>
                </div>
              </div>

              {/* Right Visual / Mockup */}
              <div className="lg:col-span-5">
                <HeroMockup />
              </div>
            </div>
          </div>
        </section>

        {/* 2. WHY DANA? 4 KEY PILLARS */}
        <section className="bg-white border-y border-slate-200/80 py-12 shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-black text-brand-600 uppercase tracking-wider bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
                چرا سامانه دانا؟
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                ۴ مزیت کلیدی برای ارتقای مدیریت و آرامش کادر مدرسه
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                طراحی شده بر اساس نیازهای واقعی روزانه مدیران، دبیران، مشاوران و خانواده‌ها
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5 text-right hover:border-brand-300 transition-colors">
                <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">۱. یکپارچگی کامل در یک پنجره</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  حذف دفاتر کاغذی، فایل‌های اکسل و نرم‌افزارهای پراکنده؛ همه امور آموزشی و انضباطی در یک سامانه هماهنگ.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5 text-right hover:border-brand-300 transition-colors">
                <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">۲. کارتابل اختصاصی ۷ نقش</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  میز کار مستقل و متناسب برای مدیر، معاون، معلم، مشاور، دانش‌آموز و ولی، بدون شلوغی و تداخل وظایف.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5 text-right hover:border-brand-300 transition-colors">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">۳. پرونده جامع ۳۶۰° دانش‌آموز</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  مشاهده یکجای وضعیت نمرات، تکالیف، ساعات مطالعه، حضور و غیاب و نمودارهای پیشرفت تحصیلی.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5 text-right hover:border-brand-300 transition-colors">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">۴. امنیت و تفکیک مستقل داده‌ها</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  تفکیک قطعی اطلاعات هر مدرسه با کنترل سطوح دسترسی، امنیت اطلاعات خانوادگی و پایداری محاسبات.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. CORE MODULES / FEATURES SECTION */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
              امکانات و ماژول‌ها
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              پوشش کامل نیازهای آموزشی و مدیریتی
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              طراحی ماژولار و هماهنگ که فرآیندهای سنتی و پراکنده مدرسه را در یک ساختار منظم تجمیع می‌کند.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Module 1: School Mgmt */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <School className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">مدیریت ساختار و کاربران</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                تعریف پایه‌ها، کلاس‌ها، دروس، انتساب کادر، مدیریت سقف ظرفیت، ثبت‌نام دانش‌آموزان و کنترل دقیق لایسنس مدرسه.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ مدیریت کاربران و فعال/غیرفعال‌سازی</li>
                <li className="flex items-center gap-2">✓ تخصیص دروس و دبیران مربوطه</li>
                <li className="flex items-center gap-2">✓ گروه‌بندی کلاسی و ثبت‌نام دانش‌آموزان</li>
              </ul>
            </div>

            {/* Module 2: Exams & Tasks */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <FileCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">آزمون‌ها، تکالیف و ارزیابی</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                بانک جامع سؤالات، برگزاری آزمون‌های زمان‌دار، تصحیح خودکار و تشریحی، تکالیف با مهلت تحویل و صدور کارنامه.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ سؤالات تستی، تشریحی و فرمول‌های علمی و ریاضی</li>
                <li className="flex items-center gap-2">✓ پیگیری وضعیت تحویل و نمره‌دهی تکالیف</li>
                <li className="flex items-center gap-2">✓ تحلیل میانگین نمرات و توزیع نتایج</li>
              </ul>
            </div>

            {/* Module 3: Study Planning & Counseling */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">مشاوره و برنامه‌ریزی مطالعاتی</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                تدوین برنامه درسی شخصی‌سازی‌شده توسط مشاور، ثبت سریع گزارش کار روزانه توسط دانش‌آموز و پایش انطباق مطالعه.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ زمان‌بندی مباحث و فعالیت‌های درسی</li>
                <li className="flex items-center gap-2">✓ ثبت ساعات مطالعه و درصد پیشرفت</li>
                <li className="flex items-center gap-2">✓ کارتابل پایش دانش‌آموزان برای مشاور</li>
              </ul>
            </div>

            {/* Module 4: Schedules & Calendar */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
                <CalendarDays className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">برنامه هفتگی و تقویم رویدادها</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                جدول برنامه کلاسی هفتگی با موتور تشخیص تداخل سه‌گانه (دبیر، کلاس و اتاق)، تولید خودکار جلسات و تقویم متمرکز.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ الگوریتم جلوگیری از هم‌پوشانی زمانی</li>
                <li className="flex items-center gap-2">✓ تقویم تجمیعی جلسات، آزمون‌ها و تکالیف</li>
                <li className="flex items-center gap-2">✓ تولید دسته‌ای جلسات با قابلیت ضدتکرار</li>
              </ul>
            </div>

            {/* Module 5: Attendance */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">حضور و غیاب و انضباط آموزشی</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                ثبت وضعیت لحظه‌ای حضور، غیبت، تأخیر و موجه برای هر جلسه کلاسی، آمار تفکیکی و شاخص‌های نظارتی حمایتی.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ ثبت سریع و یکپارچه وضعیت با یک کلیک</li>
                <li className="flex items-center gap-2">✓ نرخ انضباط حضور با ایمنی کامل ریاضی</li>
                <li className="flex items-center gap-2">✓ شاخص نظارتی مبتنی بر قاعده بدون برچسب تشخیصی</li>
              </ul>
            </div>

            {/* Module 6: Parent Portal */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">پرتال اولیا و شبکه ارتباطی</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                دسترسی اختصاصی و امن والدین به وضعیت تحصیلی فرزندان، کارنامه نمرات، برنامه مطالعاتی و اعلان‌های سامانه.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                <li className="flex items-center gap-2">✓ سوییچ سریع میان چند فرزند در یک خانواده</li>
                <li className="flex items-center gap-2">✓ اعلان‌های خودکار بروزرسانی برنامه و آزمون</li>
                <li className="flex items-center gap-2">✓ حفظ حریم خصوصی خانواده‌ها و دسترسی امن به پرونده فرزندان</li>
              </ul>
            </div>
          </div>

          <div className="text-center pt-4">
            <Link
              href="/features"
              className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 hover:text-brand-800 transition"
            >
              <span>مشاهده جزئیات فنی و مستندات تمامی ماژول‌ها</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* 4. ROLES SHOWCASE SECTION */}
        <section id="roles" className="bg-white border-y border-slate-200/80 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200">
                نقش‌ها و دسترسی‌ها
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                یک سامانه، برای تمام اعضای خانواده مدرسه
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                هر کاربر بر اساس جایگاه و مسئولیت خود، کارتابل و دسترسی‌های متناسب دریافت می‌کند.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Role: School Admin */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs">
                    <School className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">مدیر مدرسه</h3>
                    <span className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium">مدیریت واحد آموزشی</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  مدیریت ساختار مدرسه، تعریف شعب و کاربران، تخصیص دبیران، برنامه‌ریزی کلاسی، نظارت بر آزمون‌ها و گزارش‌های کلان مدیریتی.
                </p>
              </div>

              {/* Role: Vice Principal */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-cyan-600 text-white shadow-xs">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">معاون آموزشی</h3>
                    <span className="text-[11px] text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full font-medium">معاونت اجرایی و انضباطی</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  نظارت مستمر بر کلاس‌ها، کارتابل تسک‌ها و ارجاعات، پیگیری وضعیت آزمون‌ها، نظارت بر حضور و غیاب و امور انضباطی.
                </p>
              </div>

              {/* Role: Teacher */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-xs">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">دبیر و معلم</h3>
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">تدریس و ارزشیابی</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  مدیریت کلاس‌ها و دروس منتسب، ارسال تکالیف و تصحیح پاسخ‌ها، طراحی آزمون‌ها، ثبت حضور و غیاب و مشاهده کارنامه درسی.
                </p>
              </div>

              {/* Role: Counselor */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-600 text-white shadow-xs">
                    <HeartHandshake className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">مشاور تحصیلی</h3>
                    <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-medium">هدایت و برنامه‌ریزی</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  تدوین برنامه‌های مطالعاتی فردی، بررسی گزارش کارهای ثبت‌شده، پایش روند ۳۰ روز اخیر و هدایت انگیزشی دانش‌آموزان.
                </p>
              </div>

              {/* Role: Student */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-600 text-white shadow-xs">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">دانش‌آموز</h3>
                    <span className="text-[11px] text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full font-medium">یادگیری و ارزیابی</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  مشاهده برنامه درسی روزانه، شرکت در آزمون‌ها، تحویل آنلاین تکالیف، ثبت سریع گزارش کار مطالعه و پایش کارنامه تحصیلی.
                </p>
              </div>

              {/* Role: Parent */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-rose-600 text-white shadow-xs">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">اولیا و سرپرست</h3>
                    <span className="text-[11px] text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full font-medium">پایش و همراهی خانه</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  مشاهده برخط وضعیت تحصیلی فرزند، نمرات آزمون‌ها، تکالیف درسی، روند حضور و غیاب و دریافت اعلان‌های رسمی مدرسه.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. SPOTLIGHT: STUDENT 360 */}
        <section id="student360" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-brand-950 text-white rounded-3xl p-8 lg:p-12 shadow-xl border border-slate-800">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-bold border border-white/15">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>قابلیت شاخص سامانه دانا</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
                  پرونده جامع ۳۶۰ درجه؛
                  <span className="block text-indigo-300">
                    تصویر کامل و چندبُعدی از وضعیت هر دانش‌آموز
                  </span>
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  به جای گزارش‌های کاغذی و پراکنده، پرونده ۳۶۰ درجه کلیه ابعاد تحصیلی،
                  مشاوره‌ای، انضباطی و مهارتی دانش‌آموز را در یک نگاه تحلیلی ارائه می‌دهد.
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-xs font-bold text-white block">کارنامه و نمرات آزمون‌ها</span>
                    <span className="text-[11px] text-slate-300 block">تحلیل میانگین، نمرات و توزیع عملکرد دروس</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-xs font-bold text-white block">برنامه‌ریزی و ساعات مطالعه</span>
                    <span className="text-[11px] text-slate-300 block">پایش گزارش کارهای روزانه و انطباق با برنامه</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-xs font-bold text-white block">انضباط و حضور در کلاس</span>
                    <span className="text-[11px] text-slate-300 block">ثبت جلسات کلاسی، غیبت‌ها و ورود با تأخیر</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                    <span className="text-xs font-bold text-white block">تایم‌لاین رویدادهای تحصیلی</span>
                    <span className="text-[11px] text-slate-300 block">تاریخچه رویدادها از ابتدای سال تحصیلی</span>
                  </div>
                </div>
              </div>

              {/* Card preview representation */}
              <div className="lg:col-span-5 bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-black text-white">
                      ۳۶۰°
                    </div>
                    <div>
                      <div className="font-bold text-sm text-white">پرونده هوشمند دانش‌آموز</div>
                      <div className="text-[11px] text-slate-300">نمای تفکیکی ۶ ماژول اصلی</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    فعال
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white/5 flex items-center justify-between">
                    <span className="text-slate-300">شاخص انضباط حضور:</span>
                    <span className="font-bold text-emerald-300 font-mono">۹۶٪ (حضور کامل)</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 flex items-center justify-between">
                    <span className="text-slate-300">ساعات مطالعه این ماه:</span>
                    <span className="font-bold text-indigo-300 font-mono">۱۲۴ ساعت</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 flex items-center justify-between">
                    <span className="text-slate-300">تحویل تکالیف درسی:</span>
                    <span className="font-bold text-amber-300 font-mono">۱۸ از ۲۰ تکلیف</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 flex items-center justify-between">
                    <span className="text-slate-300">معدل کل آزمون‌ها:</span>
                    <span className="font-bold text-brand-300 font-mono">۱۸.۴۰ از ۲۰</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. SPOTLIGHT: SECURITY & MULTI-TENANT */}
        <section id="security" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              امنیت و پایداری
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              اطلاعات مدرسه شما، با دسترسی کنترل‌شده و ایمن
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              رعایت استانداردهای امنیتی سطح سازمان جهت صیانت از داده‌های تحصیلی دانش‌آموزان و مدارس.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">تفکیک کامل اطلاعات مدارس</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                اطلاعات هر واحد آموزشی به صورت قطعی و امن در سطح پایگاه‌داده تفکیک شده است. هیچ مدیریتی امکان دسترسی به داده‌های مدرسه دیگر را ندارد.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">سطوح دسترسی متناسب با نقش</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                تمام صفحات و عملکردهای سامانه با لایه‌های نظارتی محافظت می‌شوند؛ معلمان فقط به کلاس‌های خود و اولیا منحصراً به پرونده فرزندان خود دسترسی دارند.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">ثبت و ممیزی رویدادهای مهم</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                تمامی اقدامات حساس اداری شامل ثبت‌نام، تخصیص دبیر، ثبت نمره، تغییر برنامه و حضور و غیاب با مشخصات مجری و زمان دقیق ذخیره می‌شوند.
              </p>
            </div>
          </div>
        </section>

        {/* 7. HOW IT WORKS (4 STEPS) */}
        <section className="bg-white border-y border-slate-200/80 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
                مسیر استقرار
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                چهار گام ساده تا مدیریت هوشمند مدرسه
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                فرآیند استقرار سریع، بدون پیچیدگی و منطبق بر تقویم آموزشی رسمی.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/60 relative space-y-2">
                <div className="text-2xl font-black text-brand-600 font-mono">۰۱</div>
                <h3 className="font-bold text-slate-900 text-sm">راه‌اندازی مدرسه و لایسنس</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  تعریف مشخصات واحد آموزشی، کد مدرسه و تعیین سقف ظرفیت مجاز دانش‌آموزان و کادر.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/60 relative space-y-2">
                <div className="text-2xl font-black text-indigo-600 font-mono">۰۲</div>
                <h3 className="font-bold text-slate-900 text-sm">تعریف ساختار آموزشی و کادر</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  پیکربندی پایه‌ها، ایجاد کلاس‌ها، ثبت دروس، انتساب دبیران و مشاوران و ثبت‌نام دانش‌آموزان.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/60 relative space-y-2">
                <div className="text-2xl font-black text-purple-600 font-mono">۰۳</div>
                <h3 className="font-bold text-slate-900 text-sm">اجرای آموزش و حضور و غیاب</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  ثبت برنامه کلاسی، ثبت روزانه حضور دانش‌آموزان، ارسال تکالیف درسی و برگزاری آزمون‌ها.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/60 relative space-y-2">
                <div className="text-2xl font-black text-emerald-600 font-mono">۰۴</div>
                <h3 className="font-bold text-slate-900 text-sm">پایش هوشمند و گزارش‌گیری</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  مشاهده داشبوردهای مدیریتی، بررسی پرونده ۳۶۰ درجه دانش‌آموزان و ارائه گزارش به اولیا.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 8. FINAL CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 rounded-3xl p-8 sm:p-12 text-white text-center space-y-6 shadow-xl shadow-brand-500/10">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md mx-auto flex items-center justify-center font-black text-2xl">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>

            <div className="space-y-2 max-w-xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                آماده‌اید مدیریت مدرسه را یکپارچه‌تر کنید؟
              </h2>
              <p className="text-xs sm:text-sm text-brand-100 leading-relaxed">
                هم‌اکنون وارد کارتابل شوید و امکانات جامع پلتفرم دانا را در محیط عملیاتی بررسی فرمایید.
              </p>
            </div>

            <div className="pt-2 flex justify-center">
              <Link
                href="/login"
                className="px-8 py-3.5 bg-white hover:bg-slate-50 text-brand-900 font-black rounded-2xl text-xs sm:text-sm transition-all shadow-md flex items-center gap-2 group"
              >
                <span>ورود به سامانه مدیریت مدارس</span>
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
