'use client';

import React from 'react';
import Link from 'next/link';
import { Header } from '../../components/public/Header';
import { Footer } from '../../components/public/Footer';
import {
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  HeartHandshake,
  Users,
  Layers,
  School,
  Lock,
  Code2,
  Server,
  Database,
  Cpu,
} from 'lucide-react';

export default function AboutPage() {
  const targetSchools = [
    {
      title: 'مدارس دولتی و هیئت‌امنایی',
      desc: 'مدیریت استاندارد شعب، کلاس‌های پرجمعیت و پایش نظام‌مند حضور و غیاب و آزمون‌ها.',
    },
    {
      title: 'مدارس غیردولتی و پیشرو',
      desc: 'پرونده جامع ۳۶۰ درجه، پرتال ارتباط شفاف با اولیا و مشاوره‌های تحصیلی فردی.',
    },
    {
      title: 'مجتمع‌های آموزشی چندشعبه‌ای',
      desc: 'تفکیک مستقل اطلاعات هر شعبه همراه با نظارت متمرکز مدیریت ارشد مجتمع.',
    },
  ];

  const corePrinciples = [
    {
      title: 'کاهش بار اداری و رهایی از کاغذبازی',
      desc: 'نرم‌افزار مدرسه باید وقت کادر آموزشی را آزاد کند تا معلمان و مشاوران به جای درگیری با کارهای تکراری دفتری، بر رشد و تربیت دانش‌آموزان تمرکز کنند.',
      icon: Layers,
    },
    {
      title: 'ارتباط شفاف و صادقانه با خانواده‌ها',
      desc: 'والدین حق دارند تصویری واقعی، به‌روز و جامع از وضعیت تحصیلی و انضباطی فرزند خود داشته باشند، بدون اینکه نیاز به مراجعات مکرر حضوری باشد.',
      icon: Users,
    },
    {
      title: 'رویکرد مشاوره‌ای حمایتی و بدون برچسب',
      desc: 'سامانه در تحلیل افت تحصیلی یا تغییر رفتار مطالعاتی دانش‌آموز، به جای برچسب‌گذاری، فرصت‌های مداخله تربیتی و هدایت دلسوزانه را به مشاور پیشنهاد می‌دهد.',
      icon: HeartHandshake,
    },
    {
      title: 'صیانت سازش‌ناپذیر از حریم خصوصی',
      desc: 'اطلاعات تحصیلی و خانوادگی امانتی ارزشمند نزد ماست. تفکیک کامل داده‌های مدارس و کنترل دقیق سطوح دسترسی، خط قرمز طراحی داناست.',
      icon: ShieldCheck,
    },
  ];

  const technologies = [
    {
      name: 'Next.js 14',
      role: 'فریم‌ورک مدرن و سریع فرانت‌اند با رندرینگ بهینه و بارگذاری سریع صفحات',
      icon: Code2,
    },
    {
      name: 'NestJS',
      role: 'معماری ماژولار و ساختاریافته سمت سرور برای پردازش امن و پایدار درخواست‌ها',
      icon: Server,
    },
    {
      name: 'PostgreSQL & Prisma',
      role: 'پایگاه داده رابطه‌ای سازمانی با امنیت بالا، شاخص‌گذاری دقیق و یکپارچگی داده‌ها',
      icon: Database,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-brand-500 selection:text-white">
      <Header />

      <main className="flex-1 space-y-20 py-12">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white py-16 px-4">
          <div className="max-w-7xl mx-auto text-center space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/20 text-brand-300 text-xs font-bold backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>درباره سامانه مدیریت هوشمند مدارس دانا</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl mx-auto">
              همراهی هوشمند برای آرامش و نظم مدرسه
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              «سامانه دانا» با هدف ساده‌سازی مدیریت فرآیندهای آموزشی و ایجاد هماهنگی واقعی بین مدرسه و خانه طراحی شده است.
            </p>
          </div>
        </section>

        {/* 1. What is Dana & What Problem it solves */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 shadow-xs space-y-6">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              سامانه دانا چیست؟
            </h2>
            <div className="text-slate-600 text-sm sm:text-base leading-relaxed space-y-4">
              <p>
                «سامانه دانا» یک پلتفرم نرم‌افزاری ابری و متمرکز برای مدیریت مدارس است که تمامی امور روزمره یک واحد آموزشی اعم از سازمان‌دهی کلاس‌ها، برنامه هفتگی، ارزشیابی و آزمون، ارسال و تصحیح تکالیف، پایش حضور و غیاب، مشاوره‌ تحصیلی و درگاه اختصاصی اولیا را در یک محیط ساده و هماهنگ گرد هم آورده است.
              </p>
            </div>

            <div className="pt-6 border-t border-slate-100 space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                چه مسئله‌ای را حل می‌کند؟
              </h3>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                در بسیاری از مدارس، کادر آموزشی ناچارند به صورت همزمان از چند برنامه مختلف، گروه‌های پیام‌رسان غیررسمی و فایل‌های اکسل استفاده کنند. این وضعیت منجر به اتلاف وقت، سردرگمی والدین و عدم وجود تصویری یکپارچه از وضعیت واقعی دانش‌آموزان می‌شود. دانا این پراکندگی را حذف کرده و همه داده‌ها را به شکل مستند و ایمن متمرکز می‌سازد.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Who is it for */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              برای چه مجموعه‌هایی طراحی شده؟
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              انعطاف‌پذیری دانا امکان انطباق با انواع ساختارهای آموزشی کشور را فراهم کرده است:
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            {targetSchools.map((item, idx) => (
              <div
                key={idx}
                className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-3"
              >
                <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold">
                  <School className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Our Approach */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              رویکرد ما در طراحی سامانه
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              چهار ارزش بنیادین که مسیر توسعه این محصول را هدایت می‌کنند:
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            {corePrinciples.map((item, idx) => (
              <div
                key={idx}
                className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-3"
              >
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Security and Privacy */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-6">
            <div className="flex items-center gap-3 text-emerald-400 font-bold text-xs">
              <ShieldCheck className="w-5 h-5" />
              <span>امنیت، تفکیک داده‌ها و حریم خصوصی</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              اطلاعات مدرسه شما، فقط در اختیار افراد مجاز
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
              در سامانه دانا، اطلاعات هر واحد آموزشی به شکل مستقل و ایزوله نگهداری می‌شود. دسترسی کاربران دقیقاً متناسب با نقش سازمانی آن‌ها تعریف شده است؛ به طوری که معلمان صرفاً به کلاس‌های خود، مشاوران به پرونده دانش‌آموزان تحت پوشش و اولیا منحصراً به پرونده فرزندان خود دسترسی دارند.
            </p>

            <div className="pt-4 grid sm:grid-cols-3 gap-4 text-xs text-slate-300 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>تفکیک قطعی داده‌های هر مدرسه</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>حفظ حریم خصوصی خانواده‌ها</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>ثبت و ممیزی رویدادهای اداری</span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Technology Stack (Positioned at bottom) */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              فناوری‌های به کار رفته
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              زیرساخت نرم‌افزاری مدرن و قابل اتکا
            </h2>
            <p className="text-xs text-slate-500">
              انتخاب تکنولوژی‌ها با اولویت پایداری، سرعت و امنیت در مقیاس سازمانی انجام شده است:
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-5">
            {technologies.map((tech, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2 text-right"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                    <tech.icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{tech.name}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{tech.role}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-brand-50 border border-brand-200 rounded-3xl p-8 sm:p-10 text-center space-y-4">
            <h3 className="text-xl font-bold text-slate-900">
              مشاهده سامانه در عمل
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              برای ارزیابی و بررسی قابلیت‌ها می‌توانید به آسانی وارد محیط نسخه نمایشی شوید.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <Link
                href="/login"
                className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl transition shadow-md flex items-center gap-2"
              >
                <span>مشاهده نسخه نمایشی</span>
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
