'use client';

import React, { useState } from 'react';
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
  ArrowRight,
  Eye,
  Check,
  ChevronLeft,
  LayoutDashboard,
  FileText,
  BarChart3,
  Award,
} from 'lucide-react';

export default function LandingPage() {
  const [selectedRole, setSelectedRole] = useState<number>(1); // Default to School Admin

  const rolesData = [
    {
      id: 0,
      title: 'مدیر ارشد سامانه',
      roleKey: 'SUPER_ADMIN',
      icon: Shield,
      color: 'bg-brand-800 text-white',
      badgeColor: 'bg-brand-50 text-brand-800 border-brand-200',
      tagline: 'مدیریت کلان پلتفرم و سیاست‌گذاری سازمان',
      description:
        'نظارت بر کلیه واحدهای آموزشی ثبت‌شده، مدیریت لایسنس و سقف ظرفیت مدارس، کنترل دسترسی مدیران و پایش پایداری سیستم.',
      features: [
        'تعریف و راه‌اندازی مدارس و شعب جدید',
        'تنظیم سقف ظرفیت دانش‌آموزان و معلمان برای هر مدرسه',
        'گزارش‌های کلان و لاگ ممیزی امنیتی رویدادها',
        'مدیریت دسترسی‌های سطوح عالی سازمانی',
      ],
      sampleData: 'مشاهده آمار تجمیعی مدارس • مدیریت لایسنس و فعال‌سازی شعب',
      cta: 'ورود به عنوان مدیر ارشد',
    },
    {
      id: 1,
      title: 'مدیر مدرسه',
      roleKey: 'SCHOOL_ADMIN',
      icon: School,
      color: 'bg-brand-700 text-white',
      badgeColor: 'bg-brand-100 text-brand-800 border-brand-300',
      tagline: 'فرماندهی یکپارچه واحد آموزشی و هدایت کادر',
      description:
        'میز کار جامع برای پایش عملکرد مدرسه، تعریف کلاس‌ها و دروس، انتساب دبیران، نظارت بر حضور و غیاب و ارزیابی شاخص‌های آموزشی.',
      features: [
        'داشبورد مدیریتی با کارت‌های شاخص کلیدی (KPIs)',
        'تعریف پایه‌ها، رشته‌ها، کلاس‌ها و دروس تحصیلی',
        'انتساب دبیران به کلاس‌ها و نظارت بر بار کاری کادر',
        'مشاهده پرونده ۳۶۰ درجه دانش‌آموزان و گزارش‌های تجمیعی',
      ],
      sampleData: '۸۳ دانش‌آموز • ۳۲ دبیر • ۴۲ کلاس فعال • نرخ حضور ۹۴.۲٪',
      cta: 'ورود به عنوان مدیر مدرسه',
    },
    {
      id: 2,
      title: 'معاون آموزشی',
      roleKey: 'VICE_PRINCIPAL',
      icon: Briefcase,
      color: 'bg-[#3D704E] text-white',
      badgeColor: 'bg-[#F0F7F2] text-[#2C533A] border-[#C5D9CC]',
      tagline: 'پایش مستمر انضباطی، نظارت کلاسی و کارتابل اجرایی',
      description:
        'پیگیری روزانه فرآیندهای مدرسه، مدیریت تسک‌ها و ارجاعات همکاران، بررسی وضعیت برگزاری کلاس‌ها و کنترل حضور و غیاب.',
      features: [
        'کارتابل اختصاصی مدیریت وظایف و ارجاعات اجرایی',
        'پایش برخط حضور و غیاب روزانه و موارد نیازمند بررسی',
        'نظارت بر تقویم جلسات و جدول برنامه هفتگی کلاس‌ها',
        'دسترسی سریع به اطلاعات کلاسی و دانش‌آموزان',
      ],
      sampleData: 'بررسی تسک‌های باز • پایش غیبت‌های روز • نظارت بر جلسات جاری',
      cta: 'ورود به عنوان معاون آموزشی',
    },
    {
      id: 3,
      title: 'دبیر و معلم',
      roleKey: 'TEACHER',
      icon: UserCheck,
      color: 'bg-[#4F8A63] text-white',
      badgeColor: 'bg-[#F0F7F2] text-[#2C533A] border-[#C5D9CC]',
      tagline: 'تدریس اثربخش، ارزیابی هوشمند و ارتباط کلاسی',
      description:
        'فضای کاری متمرکز برای کلاس‌های منتسب، طراحی آزمون‌های آنلاین، تعریف و تصحیح تکالیف، ثبت سریع حضور و غیاب و ثبت بازخورد نمرات.',
      features: [
        'مشاهده لیست کلاس‌ها و دانش‌آموزان هر درس',
        'ثبت اتمیک حضور، غیبت و تأخیر برای جلسات کلاسی',
        'طراحی آزمون و بانک سؤالات با فرمول‌های علمی',
        'دریافت تکالیف، تصحیح پاسخ‌ها و ثبت نمره و پیام دبیر',
      ],
      sampleData: 'کلاس دهم ریاضی (۲۸ دانش‌آموز) • ۱۸ تکلیف بررسی‌شده • ۳ آزمون فعال',
      cta: 'ورود به عنوان دبیر',
    },
    {
      id: 4,
      title: 'مشاور تحصیلی',
      roleKey: 'COUNSELOR',
      icon: HeartHandshake,
      color: 'bg-[#A97E3B] text-white',
      badgeColor: 'bg-[#FDF8ED] text-[#856128] border-[#F0E4C8]',
      tagline: 'هدایت تحصیلی، برنامه‌ریزی فردی و پایش پیشرفت',
      description:
        'تدوین برنامه‌های مطالعاتی هفتگی، بررسی گزارش کارهای روزانه دانش‌آموزان، تحلیل روند پیشرفت ۳۰ روزه و مداخله تربیتی حمایتی.',
      features: [
        'دراور جامع پرونده ۳۶۰ درجه دانش‌آموزان تحت پوشش',
        'طراحی برنامه مطالعاتی با بودجه‌بندی تستی و تشریحی',
        'بررسی گزارش کار روزانه و ساعات مطالعه ثبت‌شده',
        'شاخص‌های نظارتی حمایتی برای شناسایی نیاز به هدایت تحصیلی',
      ],
      sampleData: 'پایش ساعات مطالعه هفتگی • مقایسه برنامه با اجرا • پایش روند ۳۰ روزه',
      cta: 'ورود به عنوان مشاور',
    },
    {
      id: 5,
      title: 'دانش‌آموز',
      roleKey: 'STUDENT',
      icon: Sparkles,
      color: 'bg-[#5A8D74] text-white',
      badgeColor: 'bg-brand-50 text-brand-800 border-brand-200',
      tagline: 'یادگیری منظم، انجام تکالیف و ثبت مسیر پیشرفت',
      description:
        'میز کار شخصی شامل برنامه کلاسی روز، تکالیف منتظر تحویل، آزمون‌های پیش‌رو، برنامه مطالعاتی مشاور و ثبت آسان گزارش مطالعه روزانه.',
      features: [
        'مشاهده برنامه درسی روز جاری و ساعت برگزاری جلسات',
        'ثبت سریع گزارش کار مطالعه با محاسبه خودکار زمان',
        'ارسال پاسخ تکالیف درسی و دریافت بازخورد دبیر',
        'شرکت در آزمون‌های برخط و مشاهده کارنامه تحصیلی',
      ],
      sampleData: 'برنامه درسی امروز: ۳ جلسه • تکالیف منتظر: ۲ مورد • معدل: ۱۸.۴۰',
      cta: 'ورود به عنوان دانش‌آموز',
    },
    {
      id: 6,
      title: 'والدین و اولیا',
      roleKey: 'PARENT',
      icon: Users,
      color: 'bg-[#315C4A] text-white',
      badgeColor: 'bg-brand-50 text-brand-700 border-brand-200',
      tagline: 'پایش شفاف فرزند، همراهی با مدرسه و آرامش خاطر',
      description:
        'پرتال امن خانواده با امکان سوییچ سریع میان فرزندان، مشاهده کارنامه نمرات، وضعیت حضور و غیاب، تکالیف و اعلان‌های مدرسه.',
      features: [
        'سوییچ آسان میان چند فرزند در پایه‌ها و کلاس‌های مختلف',
        'مشاهده لحظه‌ای وضعیت حضور، غیبت یا تأخیر فرزند',
        'پایش نمرات آزمون‌ها و تکالیف بررسی‌شده توسط دبیران',
        'دریافت شفاف اعلان‌ها و رویدادهای تقویم آموزشی',
      ],
      sampleData: 'فرزند: آرمان امیدی (پایه دهم) • انضباط حضور: ۹۶٪ • معدل: ۱۸.۴۰',
      cta: 'ورود به عنوان والد',
    },
  ];

  const currentRole = rolesData[selectedRole];
  const CurrentRoleIcon = currentRole.icon;

  return (
    <div className="min-h-screen bg-[#F7F8F3] flex flex-col font-sans text-[#26332C] selection:bg-brand-600 selection:text-white">
      {/* 1. Header Component */}
      <Header />

      <main className="flex-1 space-y-24 md:space-y-32">
        {/* 2. HERO SECTION — 5-Second Clarity */}
        <section className="relative pt-12 md:pt-20 pb-6 overflow-hidden">
          {/* Subtle Ambient Background Gradient */}
          <div className="absolute top-0 right-1/2 translate-x-1/2 w-[850px] h-[450px] bg-gradient-to-b from-brand-100/40 via-[#EEF2EA]/40 to-transparent rounded-full blur-3xl -z-10 pointer-events-none"></div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Text / Message Content */}
              <div className="lg:col-span-7 space-y-6 text-center lg:text-right">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-800 text-xs font-bold shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600" />
                  <span>سامانه مدیریت هوشمند مدارس دانا</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#26332C] tracking-tight leading-[1.25]">
                  مدیریت یکپارچه مدرسه،
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-brand-800 via-brand-700 to-[#3F765D] mt-2">
                    از کلاس تا پرونده دانش‌آموز
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-[#46534B] leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  سامانه دانا مجموعه‌ای یکپارچه برای مدیریت فرآیندهای آموزشی، برنامه‌ریزی، ارزیابی،
                  مشاوره و ارتباط با خانواده‌هاست؛ تا مدیران، دبیران، مشاوران، دانش‌آموزان و والدین هرکدام
                  فضای کاری متناسب با نقش خود داشته باشند.
                </p>

                {/* Main CTAs */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                  <Link
                    href="/login"
                    className="px-7 py-3.5 bg-brand-700 hover:bg-brand-800 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all shadow-md shadow-brand-950/15 flex items-center gap-2.5 group cursor-pointer"
                  >
                    <span>مشاهده نسخه نمایشی</span>
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                  </Link>

                  <Link
                    href="/login"
                    className="px-6 py-3.5 bg-white hover:bg-[#EEF2EA] text-[#26332C] font-bold rounded-2xl text-xs sm:text-sm transition-all border border-[#DDE4DC] shadow-nature-sm flex items-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-[#46534B]" />
                    <span>ورود به سامانه</span>
                  </Link>

                  <Link
                    href="/features"
                    className="px-5 py-3.5 text-[#46534B] hover:text-brand-700 text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>آشنایی با تمام امکانات</span>
                    <ChevronLeft className="w-4 h-4" />
                  </Link>
                </div>

                {/* Sub Trust Indicators */}
                <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-5 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    فضای اختصاصی برای ۷ نقش مدرسه
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    تفکیک کامل اطلاعات هر مدرسه
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    طراحی سریع، واکنش‌گرا و فارسی
                  </span>
                </div>
              </div>

              {/* Visual Mockup Container */}
              <div className="lg:col-span-5">
                <HeroMockup />
              </div>
            </div>
          </div>
        </section>

        {/* 3. VALUE / TRUST BAR */}
        <section className="bg-white border-y border-[#DDE4DC] py-5 shadow-nature-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-6 text-xs sm:text-sm font-bold text-[#46534B]">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-brand-700"></div>
                <span>مدیریت آموزشی</span>
              </div>
              <div className="hidden sm:block text-[#DDE4DC]">•</div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#5A8D74]"></div>
                <span>برنامه‌ریزی و زمان‌بندی</span>
              </div>
              <div className="hidden sm:block text-[#DDE4DC]">•</div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#7FA68F]"></div>
                <span>ارزیابی و آزمون</span>
              </div>
              <div className="hidden sm:block text-[#DDE4DC]">•</div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#C89B52]"></div>
                <span>مشاوره و هدایت تحصیلی</span>
              </div>
              <div className="hidden sm:block text-[#DDE4DC]">•</div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#4F8A63]"></div>
                <span>ارتباط هدفمند با خانواده</span>
              </div>
            </div>
          </div>
        </section>

        {/* 4. WHY DANA? 4 PILLARS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-black text-brand-800 uppercase tracking-wider bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
              چرا سامانه دانا؟
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#26332C] tracking-tight">
              ۴ اصل کلیدی برای ارتقای مدیریت و آرامش کادر مدرسه
            </h2>
            <p className="text-xs sm:text-sm text-[#7C877F]">
              طراحی شده بر اساس نیازهای واقعی و روزمره مدیران، دبیران، مشاوران و خانواده‌ها
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-[#DDE4DC] shadow-nature-sm hover:border-brand-300 hover:shadow-nature-md transition-all space-y-3 text-right">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-800 flex items-center justify-center font-bold border border-brand-200">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#26332C] text-base">۱. یکپارچگی</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                فرآیندهای آموزشی مدرسه در یک محیط واحد تجمیع شده‌اند؛ بدون نیاز به چندین نرم‌افزار مجزا یا فایل‌های اکسل پراکنده.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-[#DDE4DC] shadow-nature-sm hover:border-brand-300 hover:shadow-nature-md transition-all space-y-3 text-right">
              <div className="w-12 h-12 rounded-2xl bg-[#EEF2EA] text-[#26332C] flex items-center justify-center font-bold border border-[#DDE4DC]">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#26332C] text-base">۲. کارتابل اختصاصی</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                هر نقش فقط ابزارها و اطلاعات مورد نیاز خود را مشاهده می‌کند؛ تا محیط کاری ساده، متمرکز و عاری از شلوغی باشد.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-[#DDE4DC] shadow-nature-sm hover:border-brand-300 hover:shadow-nature-md transition-all space-y-3 text-right">
              <div className="w-12 h-12 rounded-2xl bg-[#F0F7F2] text-[#2C533A] flex items-center justify-center font-bold border border-[#C5D9CC]">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#26332C] text-base">۳. پرونده ۳۶۰ درجه دانش‌آموز</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                نمایی یکپارچه از وضعیت آموزشی، آزمون‌ها، تکالیف، برنامه‌ریزی، ساعات مطالعه و حضور و غیاب در یک پرونده متمرکز.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-[#DDE4DC] shadow-nature-sm hover:border-brand-300 hover:shadow-nature-md transition-all space-y-3 text-right">
              <div className="w-12 h-12 rounded-2xl bg-[#FDF8ED] text-[#856128] flex items-center justify-center font-bold border border-[#F0E4C8]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-[#26332C] text-base">۴. امنیت و تفکیک اطلاعات</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                داده‌های مدارس و کاربران بر اساس سطح دسترسی و محدوده سازمانی به شکل مستقل و امن مدیریت و محافظت می‌شوند.
              </p>
            </div>
          </div>
        </section>

        {/* 5. CORE DOMAINS / FEATURES */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-brand-800 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
              امکانات و ماژول‌ها
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#26332C] tracking-tight">
              شش ستون تخصصی برای هدایت مدرسه
            </h2>
            <p className="text-xs sm:text-sm text-[#7C877F]">
              تمام جنبه‌های آموزش، انضباط و مدیریت مدرسه در ماژول‌های متصل به هم پوشش داده شده است.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Domain 1 */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm hover:shadow-nature-md transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-700">
                  <School className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#26332C]">مدیریت مدرسه</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  مدیریت ساختار آموزشی، تعریف پایه‌ها، کلاس‌ها، دروس، ثبت‌نام دانش‌آموزان و تخصیص دبیران با کنترل ظرفیت مدرسه.
                </p>
              </div>
              <div className="pt-3 border-t border-[#DDE4DC]/60 flex items-center justify-between">
                <span className="text-[11px] text-[#7C877F] font-medium">سازمان‌دهی و کادر</span>
                <Link
                  href="/features#admin"
                  className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>مشاهده جزئیات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Domain 2 */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm hover:shadow-nature-md transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F0F7F2] border border-[#C5D9CC] flex items-center justify-center text-[#2C533A]">
                  <FileCheck className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#26332C]">آموزش و تکالیف</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  تعریف تکالیف درسی با مهلت تحویل، دریافت پاسخ‌های ارسالی دانش‌آموزان، بررسی و ارزیابی همراه با ثبت بازخورد تشویقی.
                </p>
              </div>
              <div className="pt-3 border-t border-[#DDE4DC]/60 flex items-center justify-between">
                <span className="text-[11px] text-[#7C877F] font-medium">یادگیری و ارزیابی</span>
                <Link
                  href="/features#academics"
                  className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>مشاهده جزئیات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Domain 3 */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm hover:shadow-nature-md transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FDF8ED] border border-[#F0E4C8] flex items-center justify-center text-[#856128]">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#26332C]">آزمون و ارزیابی</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  ساخت آزمون‌های زمان‌دار، بانک سؤالات با فرمول‌های علمی، تصحیح خودکار تستی و تشریحی، و صدور کارنامه آنی.
                </p>
              </div>
              <div className="pt-3 border-t border-[#DDE4DC]/60 flex items-center justify-between">
                <span className="text-[11px] text-[#7C877F] font-medium">سنجش استاندارد</span>
                <Link
                  href="/features#academics"
                  className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>مشاهده جزئیات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Domain 4 */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm hover:shadow-nature-md transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F0F6F9] border border-[#CADCE6] flex items-center justify-center text-[#345363]">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#26332C]">برنامه‌ریزی و مشاوره</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  تدوین برنامه‌های مطالعاتی فردی توسط مشاور، ثبت سریع گزارش کار روزانه توسط دانش‌آموز و پایش ساعات مطالعه.
                </p>
              </div>
              <div className="pt-3 border-t border-[#DDE4DC]/60 flex items-center justify-between">
                <span className="text-[11px] text-[#7C877F] font-medium">هدایت و انگیزش</span>
                <Link
                  href="/features#counseling"
                  className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>مشاهده جزئیات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Domain 5 */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm hover:shadow-nature-md transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#F2F6F3] border border-[#C5D9CC] flex items-center justify-center text-[#2C533A]">
                  <CalendarDays className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#26332C]">برنامه هفتگی و حضور و غیاب</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  برنامه کلاسی هفتگی با موتور تشخیص و پیشگیری تداخل، ثبت اتمیک وضعیت حضور در کلاس و تقویم متمرکز رویدادها.
                </p>
              </div>
              <div className="pt-3 border-t border-[#DDE4DC]/60 flex items-center justify-between">
                <span className="text-[11px] text-[#7C877F] font-medium">نظم و تقویم کلاسی</span>
                <Link
                  href="/features#scheduling"
                  className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>مشاهده جزئیات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Domain 6 */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm hover:shadow-nature-md transition-all space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-800">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#26332C]">ارتباط با والدین</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  دسترسی اختصاصی و مطمئن والدین به روند تحصیلی فرزند، مشاهده نمرات، تکالیف، کارنامه حضور و غیاب و اعلان‌ها.
                </p>
              </div>
              <div className="pt-3 border-t border-[#DDE4DC]/60 flex items-center justify-between">
                <span className="text-[11px] text-[#7C877F] font-medium">پیوند خانه و مدرسه</span>
                <Link
                  href="/features#parent"
                  className="text-xs font-bold text-brand-700 hover:text-brand-900 flex items-center gap-1 cursor-pointer"
                >
                  <span>مشاهده جزئیات</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 6. FOR EVERY ROLE: INTERACTIVE SHOWCASE */}
        <section id="roles" className="bg-white border-y border-[#DDE4DC] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold text-brand-800 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
                نقش‌ها و دسترسی‌ها
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#26332C] tracking-tight">
                هر نقش، فضای کاری خودش را دارد
              </h2>
              <p className="text-xs sm:text-sm text-[#7C877F]">
                برای بررسی فضای کاری هر یک از ۷ نقش سامانه، روی نام آن کلیک فرمایید:
              </p>
            </div>

            {/* Role Tab Selector Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2 max-w-4xl mx-auto">
              {rolesData.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedRole(r.id)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    selectedRole === r.id
                      ? 'bg-brand-700 text-white shadow-md shadow-brand-950/20'
                      : 'bg-[#EEF2EA] hover:bg-[#E2ECE5] text-[#26332C]'
                  }`}
                >
                  <r.icon className="w-3.5 h-3.5" />
                  <span>{r.title}</span>
                </button>
              ))}
            </div>

            {/* Selected Role Interactive Card */}
            <div className="bg-[#FAFBF7] border border-[#DDE4DC] rounded-3xl p-6 sm:p-10 transition-all max-w-4xl mx-auto shadow-nature-sm">
              <div className="grid md:grid-cols-12 gap-8 items-center">
                <div className="md:col-span-7 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs ${currentRole.color}`}>
                      <CurrentRoleIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-[#26332C]">{currentRole.title}</h3>
                      <p className="text-xs text-[#7C877F]">{currentRole.tagline}</p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#46534B] leading-relaxed">
                    {currentRole.description}
                  </p>

                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-bold text-[#26332C] block">قابلیت‌های برجسته این میز کار:</span>
                    <ul className="grid sm:grid-cols-2 gap-2 text-xs text-[#46534B]">
                      {currentRole.features.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#4F8A63] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="md:col-span-5 bg-white rounded-2xl p-5 border border-[#DDE4DC] shadow-nature-sm space-y-4">
                  <div className="text-[11px] font-bold text-[#7C877F] uppercase tracking-wider">
                    نمونه اطلاعات قابل مشاهده
                  </div>
                  <div className="p-3 bg-[#FAFBF7] rounded-xl text-xs font-medium text-[#26332C] leading-relaxed border border-[#DDE4DC]">
                    {currentRole.sampleData}
                  </div>
                  <Link
                    href="/login"
                    className="w-full py-3 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm shadow-brand-950/15 cursor-pointer"
                  >
                    <span>{currentRole.cta}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. SPOTLIGHT: STUDENT 360 */}
        <section id="student360" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-[#14251E] via-[#1B3028] to-[#14251E] text-white rounded-3xl p-8 lg:p-12 shadow-xl border border-[#263D32]">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#C5D9CC] text-xs font-bold border border-white/15">
                  <Sparkles className="w-3.5 h-3.5 text-[#C89B52]" />
                  <span>پرونده ۳۶۰ درجه دانش‌آموز</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
                  یک تصویر کامل از مسیر آموزشی دانش‌آموز
                </h2>

                <p className="text-xs sm:text-sm text-[#C5D9CC] leading-relaxed">
                  پرونده ۳۶۰ درجه دانش‌آموز، اطلاعات آموزشی و فعالیت‌های مرتبط را در یک نمای واحد در اختیار افراد مجاز قرار می‌دهد؛ به گونه‌ای که مدیران، دبیران و مشاوران در چند ثانیه از وضعیت دانش‌آموز مطلع شوند.
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <User className="w-4 h-4 text-[#A8C5B3]" />
                    <span>مشخصات فردی و هویتی</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#A8C5B3]" />
                    <span>کارنامه نمرات و آزمون‌ها</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-[#A8C5B3]" />
                    <span>تکالیف درسی و بازخوردها</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#A8C5B3]" />
                    <span>حضور و غیاب و انضباط</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-[#A8C5B3]" />
                    <span>برنامه مطالعاتی مشاور</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#A8C5B3]" />
                    <span>گزارش کار و ساعات مطالعه</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#A8C5B3]" />
                    <span>کلاس‌ها و دروس اختصاص‌یافته</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#A8C5B3]" />
                    <span>تایم‌لاین رویدادهای تحصیلی</span>
                  </div>
                </div>
              </div>

              {/* Student 360 Visual Mockup */}
              <div className="lg:col-span-6 bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/15 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-700/80 border border-brand-500/40 flex items-center justify-center font-black text-white text-sm">
                      ۳۶۰°
                    </div>
                    <div>
                      <div className="font-bold text-sm text-white">پرونده تحصیلی: آرمان امیدی</div>
                      <div className="text-[11px] text-[#A8C0AE]">پایه دهم ریاضی • کد دانش‌آموزی: ۴۰۴۰۱۰</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#4F8A63]/20 text-[#A8C0AE] border border-[#4F8A63]/40">
                    وضعیت تحصیلی پایدار
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/5 space-y-1">
                    <span className="text-[11px] text-[#A8C0AE] block">انضباط و حضور در کلاس:</span>
                    <span className="font-bold text-[#A8C0AE] text-sm font-mono">۹۶٪ حضور کامل</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 space-y-1">
                    <span className="text-[11px] text-[#A8C0AE] block">ساعات مطالعه این ماه:</span>
                    <span className="font-bold text-[#C5D9CC] text-sm font-mono">۱۲۴ ساعت</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 space-y-1">
                    <span className="text-[11px] text-[#A8C0AE] block">تحویل تکالیف درسی:</span>
                    <span className="font-bold text-[#F0E4C8] text-sm font-mono">۱۸ از ۲۰ تکلیف</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 space-y-1">
                    <span className="text-[11px] text-[#A8C0AE] block">معدل کل آزمون‌ها:</span>
                    <span className="font-bold text-brand-200 text-sm font-mono">۱۸.۴۰ از ۲۰</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#A8C0AE]">
                  <span>قابل دسترسی برای: مدیر، مشاور، دبیر و ولی</span>
                  <Link
                    href="/login"
                    className="text-[#C5D9CC] hover:text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>مشاهده در دمو</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. HOW IT WORKS (4 SIMPLE STEPS) */}
        <section className="bg-white border-y border-[#DDE4DC] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold text-brand-800 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
                مسیر استقرار
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#26332C] tracking-tight">
                شروع کار با سامانه دانا ساده است
              </h2>
              <p className="text-xs sm:text-sm text-[#7C877F]">
                چهار گام ساده تا مدیریت یکپارچه و هوشمند مدرسه شما:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-3xl bg-[#FAFBF7] border border-[#DDE4DC] space-y-3 relative text-right">
                <div className="text-2xl font-black text-brand-700 font-mono">۰۱</div>
                <h3 className="font-bold text-[#26332C] text-sm">ایجاد مدرسه و ساختار</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  مدرسه خود را ایجاد و ساختار آموزشی، پایه‌ها و دوره‌های تحصیلی را تعریف کنید.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FAFBF7] border border-[#DDE4DC] space-y-3 relative text-right">
                <div className="text-2xl font-black text-brand-700 font-mono">۰۲</div>
                <h3 className="font-bold text-[#26332C] text-sm">مدیریت کاربران و کلاس‌ها</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  دانش‌آموزان، دبیران و کلاس‌ها را مدیریت کنید و دروس را به دبیران مربوطه اختصاص دهید.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FAFBF7] border border-[#DDE4DC] space-y-3 relative text-right">
                <div className="text-2xl font-black text-brand-700 font-mono">۰۳</div>
                <h3 className="font-bold text-[#26332C] text-sm">اجرای فرآیندهای آموزشی</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  فرآیندهای آموزشی، آزمون‌ها، تکالیف، برنامه هفتگی و حضور و غیاب را به سادگی اجرا کنید.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FAFBF7] border border-[#DDE4DC] space-y-3 relative text-right">
                <div className="text-2xl font-black text-brand-700 font-mono">۰۴</div>
                <h3 className="font-bold text-[#26332C] text-sm">پایش از طریق داشبوردها</h3>
                <p className="text-xs text-[#46534B] leading-relaxed">
                  وضعیت مدرسه و پیشرفت تحصیلی دانش‌آموزان را از طریق داشبوردهای لحظه‌ای دنبال کنید.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 9. DASHBOARD PREVIEW — YOUR SCHOOL AT A GLANCE */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-brand-800 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
              پیش‌نمایش سامانه
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#26332C] tracking-tight">
              مدرسه شما، در یک نگاه
            </h2>
            <p className="text-xs sm:text-sm text-[#7C877F]">
              خلاصه آماری واقعی از یک واحد آموزشی فعال در سامانه دانا:
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-[#DDE4DC] p-6 sm:p-8 shadow-nature-sm space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
              <div className="p-4 rounded-2xl bg-[#FAFBF7] border border-[#DDE4DC]">
                <span className="text-xs text-[#7C877F] block">دانش‌آموزان</span>
                <span className="text-2xl font-black text-[#26332C] block mt-1">۸۳ نفر</span>
                <span className="text-[10px] text-[#4F8A63] font-bold block mt-0.5">ثبت‌نام فعال</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAFBF7] border border-[#DDE4DC]">
                <span className="text-xs text-[#7C877F] block">دبیران و کادر</span>
                <span className="text-2xl font-black text-[#26332C] block mt-1">۳۲ نفر</span>
                <span className="text-[10px] text-brand-700 font-bold block mt-0.5">کادر آموزشی</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAFBF7] border border-[#DDE4DC]">
                <span className="text-xs text-[#7C877F] block">کلاس‌های درس</span>
                <span className="text-2xl font-black text-[#26332C] block mt-1">۴۲ کلاس</span>
                <span className="text-[10px] text-[#5A8D74] font-bold block mt-0.5">شعب فعال</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAFBF7] border border-[#DDE4DC]">
                <span className="text-xs text-[#7C877F] block">نرخ حضور کلاسی</span>
                <span className="text-2xl font-black text-[#2C533A] block mt-1">۹۴.۲٪</span>
                <span className="text-[10px] text-[#2C533A] font-bold block mt-0.5">انضباط مستمر</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAFBF7] border border-[#DDE4DC]">
                <span className="text-xs text-[#7C877F] block">میانگین آزمون‌ها</span>
                <span className="text-2xl font-black text-brand-700 block mt-1">۱۷.۸۵</span>
                <span className="text-[10px] text-brand-700 font-bold block mt-0.5">از ۲۰ نمره</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAFBF7] border border-[#DDE4DC]">
                <span className="text-xs text-[#7C877F] block">تحویل تکالیف</span>
                <span className="text-2xl font-black text-[#856128] block mt-1">۸۸٪</span>
                <span className="text-[10px] text-[#856128] font-bold block mt-0.5">تکالیف درسی</span>
              </div>
            </div>

            <div className="p-4 bg-brand-50 border border-brand-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-700 text-white flex items-center justify-center font-bold shrink-0">
                  <LayoutDashboard className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs text-brand-950">
                    میز کار کامل را با داده‌های واقعی آزمایش کنید
                  </div>
                  <div className="text-[11px] text-brand-800">
                    بدون نیاز به ثبت‌نام، با کلیک بر روی دکمه مقابل وارد محیط نمایشی شوید.
                  </div>
                </div>
              </div>
              <Link
                href="/login"
                className="px-5 py-2.5 bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold rounded-xl transition shadow-xs shrink-0 cursor-pointer"
              >
                ورود به محیط دمو
              </Link>
            </div>
          </div>
        </section>

        {/* 10. SECURITY & PRIVACY — CUSTOMER FRIENDLY */}
        <section id="security" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-[#2C533A] bg-[#F0F7F2] px-3 py-1 rounded-full border border-[#C5D9CC]">
              امنیت و اعتماد سازمانی
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#26332C] tracking-tight">
              اطلاعات هر مدرسه، در محدوده خودش
            </h2>
            <p className="text-xs sm:text-sm text-[#7C877F]">
              حفاظت همه‌جانبه از اطلاعات دانش‌آموزان و خانواده‌ها با استانداردهای سازمانی
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F0F7F2] border border-[#C5D9CC] flex items-center justify-center text-[#2C533A]">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#26332C]">دسترسی متناسب با نقش</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                هر کاربر بر اساس نقش سازمانی خود فقط به بخش‌ها و اطلاعات مجاز مربوط به مسئولیتش دسترسی دارد.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-700">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#26332C]">تفکیک اطلاعات مدارس</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                اطلاعات مدارس مختلف کاملاً مستقل و جداگانه نگهداری شده و هیچ مدرسه‌ای به اطلاعات مدرسه دیگر دسترسی ندارد.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EEF2EA] border border-[#DDE4DC] flex items-center justify-center text-[#26332C]">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#26332C]">حفاظت از اطلاعات کاربران</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                اطلاعات حساس کاربران و گذرواژه‌ها محافظت شده و در هیچ بخش یا پاسخ عمومی نمایش داده نمی‌شوند.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-[#DDE4DC] shadow-nature-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FDF8ED] border border-[#F0E4C8] flex items-center justify-center text-[#856128]">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#26332C]">ثبت رویدادهای مهم</h3>
              <p className="text-xs text-[#46534B] leading-relaxed">
                عملیات حساس سازمانی شامل ثبت‌نام، تخصیص‌ها، نمرات و تغییرات با کاربر مجری و زمان دقیق ثبت می‌شوند.
              </p>
            </div>
          </div>
        </section>

        {/* 11. FINAL CTA SECTION */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-brand-800 via-brand-700 to-brand-600 rounded-3xl p-8 sm:p-12 text-white text-center space-y-6 shadow-xl shadow-brand-950/20">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md mx-auto flex items-center justify-center font-black text-2xl">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>

            <div className="space-y-2 max-w-xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                آماده‌اید مدیریت مدرسه را یکپارچه کنید؟
              </h2>
              <p className="text-xs sm:text-sm text-brand-100 leading-relaxed">
                سامانه دانا را در محیط واقعی محصول مشاهده کنید و با امکانات آن برای نقش‌های مختلف آشنا شوید.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="px-8 py-3.5 bg-white hover:bg-[#EEF2EA] text-brand-900 font-black rounded-2xl text-xs sm:text-sm transition-all shadow-md flex items-center gap-2 group cursor-pointer"
              >
                <span>مشاهده نسخه نمایشی</span>
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/login"
                className="px-6 py-3.5 bg-white/15 hover:bg-white/20 text-white font-bold rounded-2xl text-xs sm:text-sm transition-all border border-white/20 flex items-center gap-2 cursor-pointer"
              >
                <span>ورود به سامانه</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 12. Footer Component */}
      <Footer />
    </div>
  );
}
