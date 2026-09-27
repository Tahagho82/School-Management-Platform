'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '../../components/public/Header';
import { Footer } from '../../components/public/Footer';
import {
  School,
  BookOpen,
  Award,
  HeartHandshake,
  CalendarDays,
  UserCheck,
  Users,
  BarChart3,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Clock,
  ShieldCheck,
  Check,
} from 'lucide-react';

export default function FeaturesPage() {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = [
    {
      id: 'admin',
      name: 'مدیریت مدرسه',
      icon: School,
      tagline: 'ساختار، کلاس‌ها، کاربران و سهمیه‌ها',
      color: 'from-brand-800 to-brand-700',
      badgeColor: 'bg-brand-50 text-brand-800 border-brand-200',
      features: [
        {
          title: 'مدیریت پایه‌ها، کلاس‌ها و دروس',
          whatItDoes: 'تعریف ساختار آموزشی مدرسه، پایه‌های تحصیلی (دهم، یازدهم، دوازدهم)، رشته‌ها و انتساب دروس به کلاس‌ها با ثبت ظرفیت.',
          whoUses: 'مدیر مدرسه و معاون آموزشی',
          problemSolved: 'حذف ناهماهنگی در تعریف شعب و جلوگیری از پراکندگی اطلاعات دانش‌آموزان و ساعات تدریس.',
        },
        {
          title: 'انتساب دبیران و کنترل بار کاری',
          whatItDoes: 'تعیین دبیر مشخص برای هر درس و کلاس همراه با کنترل سرفصل‌های آموزشی و زمان‌بندی هفتگی.',
          whoUses: 'مدیر مدرسه',
          problemSolved: 'جلوگیری از تداخل ساعات تدریس معلمان و تضمین پوشش کامل تمام دروس سال تحصیلی.',
        },
        {
          title: 'کنترل ظرفیت و مدیریت کاربران',
          whatItDoes: 'مدیریت پرونده کادر مدرسه و دانش‌آموزان، کنترل سقف ظرفیت مجاز و فعال‌سازی یا تعلیق حساب‌ها.',
          whoUses: 'مدیر مدرسه و مدیر ارشد',
          problemSolved: 'نظارت دقیق بر سهمیه لایسنس و ممانعت از ثبت‌نام‌های فراتر از ظرفیت فیزیکی یا قانونی کلاس‌ها.',
        },
      ],
    },
    {
      id: 'academics',
      name: 'آموزش و تکالیف',
      icon: BookOpen,
      tagline: 'تکالیف درسی، اشتراک منابع و بازخورد دبیر',
      color: 'from-[#2C533A] to-[#3D704E]',
      badgeColor: 'bg-[#F0F7F2] text-[#2C533A] border-[#C5D9CC]',
      features: [
        {
          title: 'تعریف و ارسال تکلیف با مهلت تحویل',
          whatItDoes: 'بارگذاری صورت تکلیف، پیوست فایل‌های کمکی و تعیین ضرب‌الاجل دقیق برای دانش‌آموزان کلاس.',
          whoUses: 'دبیران و معلمان',
          problemSolved: 'فراموشی تکالیف توسط دانش‌آموزان و پایان دادن به ارسال نامنظم پاسخ‌ها در پیام‌رسان‌ها.',
        },
        {
          title: 'کارتابل تحویل آنلاین و بررسی پاسخ‌ها',
          whatItDoes: 'امکان بارگذاری پاسخ تکلیف توسط دانش‌آموز و مشاهده وضعیت تحویل و مهلت باقی‌مانده.',
          whoUses: 'دانش‌آموزان و دبیران',
          problemSolved: 'جمع‌آوری منظم تمرین‌ها در یک مکان امن با تاریخچه دقیق زمان ارسال.',
        },
        {
          title: 'ثبت نمره، بازخورد و راهنمایی دبیر',
          whatItDoes: 'ثبت نمره و یادداشت تشویقی یا اصلاحی توسط دبیر برای هر تکلیف ارسالی.',
          whoUses: 'دبیران، دانش‌آموزان و اولیا',
          problemSolved: 'آگاهی سریع دانش‌آموز و خانواده از نقاط قوت و ضعف پیش از امتحانات پایانی.',
        },
      ],
    },
    {
      id: 'exams',
      name: 'آزمون و ارزیابی',
      icon: Award,
      tagline: 'بانک سؤالات، آزمون آنلاین و صدور کارنامه',
      color: 'from-brand-700 to-brand-600',
      badgeColor: 'bg-brand-50 text-brand-700 border-brand-200',
      features: [
        {
          title: 'بانک سؤالات با فرمول‌های علمی و ریاضی',
          whatItDoes: 'امکان ثبت و دسته‌بندی سؤالات تستی و تشریحی با پشتیبانی از فرمول‌های ریاضی و فیزیک و شکل‌ها.',
          whoUses: 'دبیران',
          problemSolved: 'دشواری تایپ فرمول‌های پیچیده علمی و مدیریت پراکنده سؤالات امتحانی.',
        },
        {
          title: 'برگزاری آزمون‌های زمان‌دار برخط',
          whatItDoes: 'زمان‌بندی تاریخ برگزاری، محدودیت زمان پاسخگویی به دقیقه و جمع‌آوری خودکار پاسخ‌ها.',
          whoUses: 'دانش‌آموزان و دبیران',
          problemSolved: 'حذف هزینه‌های سنگین چاپ کاغذ آزمون و کنترل دقیق زمان ارزشیابی.',
        },
        {
          title: 'تصحیح خودکار و صدور کارنامه تحلیلی',
          whatItDoes: 'تصحیح آنی سؤالات چهارگزینه‌ای، کارتابل تصحیح تشریحی و محاسبه درصد، میانگین و رتبه کلاسی.',
          whoUses: 'دبیران، مدیران، دانش‌آموزان و اولیا',
          problemSolved: 'صرفه‌جویی در ساعت‌ها وقت تصحیح اوراق و صدور بی‌درنگ کارنامه برای خانواده‌ها.',
        },
      ],
    },
    {
      id: 'counseling',
      name: 'مشاوره و هدایت تحصیلی',
      icon: HeartHandshake,
      tagline: 'پرونده ۳۶۰ درجه، پایش تحصیلی و حمایت تربیتی',
      color: 'from-[#856128] to-[#A97E3B]',
      badgeColor: 'bg-[#FDF8ED] text-[#856128] border-[#F0E4C8]',
      features: [
        {
          title: 'پرونده جامع ۳۶۰ درجه دانش‌آموز',
          whatItDoes: 'نمایش تجمیعی نمرات، غیبت‌ها، تکالیف، ساعات مطالعه و رویدادهای تحصیلی در یک دراور اختصاصی.',
          whoUses: 'مشاور، مدیر مدرسه و دبیران',
          problemSolved: 'تصمیم‌گیری آگاهانه درباره هدایت تحصیلی بر اساس اطلاعات مستند و چندبُعدی به جای حدس و گمان.',
        },
        {
          title: 'پایش روند ۳۰ روز اخیر',
          whatItDoes: 'تحلیل آماری ساعات مطالعه و نمرات در طول ماه با محاسبات ایمن و پایدار ریاضی.',
          whoUses: 'مشاور و مدیر مدرسه',
          problemSolved: 'تشخیص زودهنگام افت انگیزه یا افت تحصیلی پیش از موعد آزمون‌های نهایی.',
        },
        {
          title: 'هشدارهای نظارتی حمایتی',
          whatItDoes: 'شناسایی الگوهای نیازمند توجه با ادبیات حمایتی بدون برچسب‌گذاری بر روی دانش‌آموز.',
          whoUses: 'مشاور تحصیلی',
          problemSolved: 'ایجاد فضای امن برای مداخله مثبت مشاوره‌ای و حفظ کرامت انسانی دانش‌آموز.',
        },
      ],
    },
    {
      id: 'planning',
      name: 'برنامه‌ریزی مطالعاتی',
      icon: Clock,
      tagline: 'برنامه درسی هفتگی، بودجه‌بندی و گزارش کار',
      color: 'from-[#27483A] to-[#3F765D]',
      badgeColor: 'bg-brand-50 text-brand-800 border-brand-200',
      features: [
        {
          title: 'تدوین برنامه مطالعاتی اختصاصی',
          whatItDoes: 'تنظیم برنامه درسی هفتگی برای هر دانش‌آموز با تعیین ساعات مطالعه تستی و تشریحی.',
          whoUses: 'مشاور تحصیلی و دانش‌آموز',
          problemSolved: 'سردرگمی دانش‌آموز در تقسیم زمان میان دروس مختلف در طول هفته.',
        },
        {
          title: 'ثبت آسان گزارش کار روزانه',
          whatItDoes: 'فرم سریع و بهینه برای ثبت ساعات مطالعه و تعداد تست‌های زده‌شده در پایان هر روز.',
          whoUses: 'دانش‌آموز و اولیا',
          problemSolved: 'فراموشی گزارش‌دهی روزانه و تسهیل فرآیند ثبت عملکرد بدون خستگی کاربر.',
        },
        {
          title: 'سنجش انطباق برنامه با اجرا',
          whatItDoes: 'مقایسه ساعات مطالعه پیش‌بینی‌شده با ساعات واقعی اجرا و نمایش درصد تحقق برنامه.',
          whoUses: 'مشاور و خانواده',
          problemSolved: 'سنجش واقع‌بینانه عادت‌های مطالعه و اصلاح تدریجی بودجه‌بندی هفتگی.',
        },
      ],
    },
    {
      id: 'scheduling',
      name: 'برنامه هفتگی و حضور و غیاب',
      icon: UserCheck,
      tagline: 'موتور ضدتداخل، ثبت حضور و انضباط کلاسی',
      color: 'from-[#2C533A] to-[#4F8A63]',
      badgeColor: 'bg-[#F0F7F2] text-[#2C533A] border-[#C5D9CC]',
      features: [
        {
          title: 'موتور پیشگیری از تداخل برنامه هفتگی',
          whatItDoes: 'بررسی همزمان تداخل دبیر، کلاس درس و سالن در جدول زمان‌بندی هفتگی.',
          whoUses: 'معاون آموزشی و مدیر مدرسه',
          problemSolved: 'حذف خطاهای انسانی در هم‌پوشانی ساعات تدریس معلمان یا اشغال همزمان اتاق‌ها.',
        },
        {
          title: 'ثبت سریع و یکپارچه حضور و غیاب',
          whatItDoes: 'ثبت وضعیت حاضر، غایب، تأخیر یا موجه برای تمام دانش‌آموزان کلاس با یک کلیک در هر جلسه.',
          whoUses: 'دبیران و معاونت آموزشی',
          problemSolved: 'حذف دفاتر سنتی حضور و غیاب و صرفه‌جویی در وقت ارزشمند ابتدای هر جلسه درس.',
        },
        {
          title: 'محاسبه نرخ انضباط و گزارش غیبت‌ها',
          whatItDoes: 'محاسبه درصد حضور پایدار در طول ترم و نمایش موارد غیبت غیرموجه به کادر مدرسه.',
          whoUses: 'معاون مدرسه، مدیر و اولیا',
          problemSolved: 'اطلاع‌رسانی سریع غیبت‌ها به والدین و پیشگیری از بی‌نظمی‌های آموزشی.',
        },
      ],
    },
    {
      id: 'parent',
      name: 'ارتباط با والدین',
      icon: Users,
      tagline: 'پرتال اولیا، سوییچ چندفرزند و شفافیت',
      color: 'from-[#315C4A] to-[#3F765D]',
      badgeColor: 'bg-brand-50 text-brand-700 border-brand-200',
      features: [
        {
          title: 'سوییچ آسان میان فرزندان در خانواده',
          whatItDoes: 'دسترسی والدین به وضعیت تحصیلی چند فرزند در پایه‌ها یا کلاس‌های مختلف با یک حساب کاربری.',
          whoUses: 'اولیا و سرپرست خانواده',
          problemSolved: 'عدم نیاز به چند حساب کاربری مجزا برای والدینی که بیش از یک فرزند در مدرسه دارند.',
        },
        {
          title: 'مشاهده برخط نمرات و کارنامه‌ها',
          whatItDoes: 'مشاهده نمرات آزمون‌ها، تکالیف و ارزیابی دبیران به محض ثبت در سیستم.',
          whoUses: 'اولیا',
          problemSolved: 'پایان دادن به بی‌خبری والدین از نمرات ماهانه و آگاهی به موقع از روند یادگیری.',
        },
        {
          title: 'پایش حضور و غیاب و اعلان‌های مدرسه',
          whatItDoes: 'دریافت برخط وضعیت حضور و تأخیر فرزند و پیام‌های رسمی مدرسه.',
          whoUses: 'اولیا و معاونت مدرسه',
          problemSolved: 'کاهش مراجعات حضوری و تماس‌های تلفنی مکرر با دفتر مدرسه.',
        },
      ],
    },
    {
      id: 'reports',
      name: 'گزارش‌ها و تحلیل عملکرد',
      icon: BarChart3,
      tagline: 'داشبوردهای مدیریتی، شاخص‌ها و کارنامه‌ها',
      color: 'from-[#345363] to-[#4F7588]',
      badgeColor: 'bg-[#F0F6F9] text-[#345363] border-[#CADCE6]',
      features: [
        {
          title: 'داشبورد مدیریتی شاخص‌های کلیدی (KPIs)',
          whatItDoes: 'نمایش یکجای آمار دانش‌آموزان، معلمان، کلاس‌ها، نرخ حضور کلی و میانگین عملکرد.',
          whoUses: 'مدیر مدرسه و مدیر ارشد',
          problemSolved: 'بی‌نیازی از استخراج دستی آمار در جلسات هیئت امنا و گزارش‌های دوره‌ای.',
        },
        {
          title: 'تحلیل میانگین دروس و توزیع نمرات',
          whatItDoes: 'نمودارهای مقایسه‌ای میانگین نمرات کلاس‌ها و دروس مختلف برای شناسایی قوت‌ها.',
          whoUses: 'مدیر، معاون آموزشی و دبیران',
          problemSolved: 'امکان ارزیابی کیفیت تدریس و برنامه‌ریزی برای کلاس‌های تقویتی هدفمند.',
        },
        {
          title: 'تقویم یکپارچه رویدادهای آموزشی',
          whatItDoes: 'تجمیع جلسات درسی، مهلت تحویل تکالیف و تاریخ آزمون‌ها در یک تقویم منسجم.',
          whoUses: 'تمام کاربران سامانه',
          problemSolved: 'جلوگیری از تداخل امتحانات و ایجاد تعادل در بار امتحانی دانش‌آموزان.',
        },
      ],
    },
  ];

  const filteredCategories =
    activeCategory === 'all'
      ? categories
      : categories.filter((c) => c.id === activeCategory);

  return (
    <div className="min-h-screen bg-[#F7F8F3] text-[#26332C] flex flex-col font-sans selection:bg-brand-600 selection:text-white">
      <Header />

      <main className="flex-1 space-y-16 py-12">
        {/* Page Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#14251E] via-[#1B3028] to-[#14251E] text-white py-16 px-4">
          <div className="max-w-7xl mx-auto text-center space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/20 text-[#A8C5B3] text-xs font-bold backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#C89B52]" />
              <span>پوشش کامل نیازهای مدیریت و آموزش مدرسه</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl mx-auto">
              امکانات سامانه دانا
            </h1>

            <p className="text-sm sm:text-base text-[#C5D9CC] max-w-2xl mx-auto leading-relaxed">
              ۸ حوزه تخصصی طراحی‌شده بر اساس نیازهای واقعی روزانه مدارس، برای هماهنگی کامل میان مدیریت، دبیران، مشاوران، دانش‌آموزان و اولیا.
            </p>

            {/* Category Filter Pills */}
            <div className="pt-6 flex flex-wrap items-center justify-center gap-2 max-w-4xl mx-auto">
              <button
                onClick={() => setActiveCategory('all')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeCategory === 'all'
                    ? 'bg-brand-700 text-white shadow-md shadow-brand-950/20'
                    : 'bg-white/10 text-[#C5D9CC] hover:bg-white/15'
                }`}
              >
                همه امکانات (۸ حوزه)
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveCategory(c.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === c.id
                      ? 'bg-brand-700 text-white shadow-md shadow-brand-950/20'
                      : 'bg-white/10 text-[#C5D9CC] hover:bg-white/15'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Detailed Categories List */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {filteredCategories.map((cat, idx) => {
            const CatIcon = cat.icon;
            return (
              <div
                key={cat.id}
                id={cat.id}
                className="bg-white rounded-3xl border border-[#DDE4DC] p-6 sm:p-10 shadow-nature-sm hover:shadow-nature-md transition-shadow space-y-8"
              >
                {/* Category Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DDE4DC]">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${cat.color} flex items-center justify-center text-white shadow-md shadow-brand-950/20 shrink-0`}
                    >
                      <CatIcon className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${cat.badgeColor}`}>
                          بخش ۰{idx + 1}
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        {cat.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {cat.tagline}
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/login"
                    className="self-start sm:self-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-2"
                  >
                    <span>بررسی در محیط دمو</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* 3 Core Questions per Feature */}
                <div className="grid md:grid-cols-3 gap-6">
                  {cat.features.map((feat, fIdx) => (
                    <div
                      key={fIdx}
                      className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/60 flex flex-col justify-between space-y-4 hover:border-brand-200 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-brand-600 font-bold text-xs flex items-center justify-center shrink-0">
                            {fIdx + 1}
                          </span>
                          <h3 className="font-bold text-sm text-slate-900 leading-snug">
                            {feat.title}
                          </h3>
                        </div>

                        {/* What it does */}
                        <div className="space-y-1 text-xs">
                          <span className="font-bold text-slate-700 block">چه کاری انجام می‌دهد؟</span>
                          <p className="text-slate-600 leading-relaxed">{feat.whatItDoes}</p>
                        </div>

                        {/* Who uses */}
                        <div className="space-y-1 text-xs">
                          <span className="font-bold text-slate-700 block">چه کسی استفاده می‌کند؟</span>
                          <p className="text-brand-700 font-medium">{feat.whoUses}</p>
                        </div>

                        {/* Problem solved */}
                        <div className="space-y-1 text-xs">
                          <span className="font-bold text-slate-700 block">چه مشکلی را حل می‌کند؟</span>
                          <p className="text-slate-600 leading-relaxed">{feat.problemSolved}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        {/* Bottom CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-brand-600 to-indigo-600 rounded-3xl p-8 sm:p-10 text-white text-center space-y-5 shadow-lg">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              تمامی این امکانات در نسخه نمایشی فعال هستند
            </h2>
            <p className="text-xs sm:text-sm text-brand-100 max-w-xl mx-auto leading-relaxed">
              با انتخاب نقش مورد نظرتان، کارکرد واقعی ماژول‌ها و ارتباط بین آن‌ها را در محیط دمو بررسی فرمایید.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                href="/login"
                className="px-6 py-3 bg-white hover:bg-slate-50 text-brand-900 font-black rounded-xl text-xs sm:text-sm transition-all shadow-md flex items-center gap-2"
              >
                <span>ورود به محیط دمو</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
