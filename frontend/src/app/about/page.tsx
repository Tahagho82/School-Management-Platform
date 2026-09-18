'use client';

import React from 'react';
import Link from 'next/link';
import { Header } from '../../components/public/Header';
import { Footer } from '../../components/public/Footer';
import {
  ShieldCheck,
  Cpu,
  Layers,
  Sparkles,
  HeartHandshake,
  ArrowLeft,
  CheckCircle2,
  Database,
  Code2,
  Server,
  Lock,
  Compass,
  FileCheck,
  Users,
} from 'lucide-react';

export default function AboutPage() {
  const principles = [
    {
      title: 'معماری چندمستاجره و ایزولاسیون داده‌ها',
      subtitle: 'Multi-Tenant by Design',
      desc: 'جداسازی کامل اطلاعات مدارس و شعب مختلف در سطح پایگاه‌داده به گونه‌ای که اطلاعات هر مدرسه با کنترل‌های سخت‌گیرانه دسترسی محافظت شده و هیچ امکانی برای نشت اطلاعات بین‌سازمانی وجود ندارد.',
      icon: Layers,
      color: 'text-blue-500 bg-blue-50 border-blue-200',
    },
    {
      title: 'امنیت چندلایه و کنترل دسترسی نقشی',
      subtitle: 'Enterprise RBAC & IDOR Defense',
      desc: 'کنترل مجوزها در سطح ۷ نقش سازمانی مجزا. هر درخواست ورودی توسط گارد‌های امنیتی ارزیابی شده و کنترل مالکیت منابع، هرگونه حمله از نوع IDOR به پرونده دانش‌آموزان را به شکل قطعی مهار می‌کند.',
      icon: ShieldCheck,
      color: 'text-emerald-500 bg-emerald-50 border-emerald-200',
    },
    {
      title: 'محاسبات ریاضی ایمن در برابر تقسیم بر صفر',
      subtitle: 'Zero-Division Mathematical Safety',
      desc: 'در کلیه فرمول‌های محاسباتی اعم از معدل نمرات، درصد پیشرفت تکالیف، نرخ حضور و شاخص انضباط، پیش‌شرط‌های صفر و داده‌های خالی مدیریت شده تا سامانه در روزهای ابتدایی سال تحصیلی نیز پایدار عمل کند.',
      icon: Cpu,
      color: 'text-purple-500 bg-purple-50 border-purple-200',
    },
    {
      title: 'رویکرد مشاوره‌ای حمایتی و بدون برچسب',
      subtitle: 'Non-Diagnostic Pedagogical Framing',
      desc: 'سامانه در تحلیل گزارش‌کارهای مطالعاتی و الگوهای تحصیلی، از برچسب‌گذاری منفی بر روی دانش‌آموز پرهیز کرده و هشدارها را به عنوان شاخص‌های فرصت بهبود و مداخله تربیتی به مشاور ارائه می‌دهد.',
      icon: HeartHandshake,
      color: 'text-rose-500 bg-rose-50 border-rose-200',
    },
  ];

  const techStack = [
    {
      category: 'فرانت‌اند و تجربه کاربری',
      icon: Code2,
      items: [
        { name: 'Next.js 14 App Router', role: 'فریم‌ورک مدرن رندر سمت سرور و کلاینت' },
        { name: 'React & TypeScript', role: 'توسعه مؤلفه‌محور با تضمین ایمنی نوع‌داده‌ها' },
        { name: 'Tailwind CSS', role: 'طراحی واکنش‌گرا و مدرن سازگار با RTL' },
        { name: 'Vazirmatn Typography', role: 'تایپوگرافی اصیل و چشم‌نواز فارسی' },
      ],
    },
    {
      category: 'بک‌اند و سرویس‌های هسته',
      icon: Server,
      items: [
        { name: 'NestJS Framework', role: 'معماری ماژولار سازمانی با تزریق وابستگی' },
        { name: 'Node.js LTS', role: 'محیط اجرای پایدار، ناهمگام و پرسرعت' },
        { name: 'Passport & JWT Auth', role: 'احراز هویت بدون وضعیت با کنترل نشست' },
        { name: 'Role Guards & Pipes', role: 'اعتبارسنجی خودکار ورودی‌ها با Class Validator' },
      ],
    },
    {
      category: 'پایگاه داده و کیفیت نرم‌افزار',
      icon: Database,
      items: [
        { name: 'PostgreSQL Enterprise', role: 'پایگاه‌داده رابطه‌ای امن و مقیاس‌پذیر' },
        { name: 'Prisma ORM', role: 'نگاشت نوع‌دار مدل‌های داده با ایندکس‌های بهینه' },
        { name: 'Automated Regression Suites', role: 'بیش از ۴۶۰ آزمون خودکار یکپارچه' },
        { name: 'Audit Log Trail', role: 'ثبت جامع تراکنش‌ها و وقایع حساس' },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-brand-500 selection:text-white">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white py-20 px-4">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(14,165,233,0.15),rgba(255,255,255,0))]"></div>
          <div className="max-w-7xl mx-auto relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/20 text-brand-300 text-xs font-semibold mb-6 backdrop-blur-xs">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>مأموریت و استانداردهای توسعه نرم‌افزار</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-4xl mx-auto">
              داستان خلق «سامانه دانا» <br />
              <span className="bg-gradient-to-r from-brand-300 via-sky-200 to-indigo-300 bg-clip-text text-transparent">
                همگرایی مهندسی نرم‌افزار پیشرفته و نیازهای واقعی آموزش
              </span>
            </h1>
            <p className="mt-6 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              «سامانه دانا» حاصل یک بازطراحی عمیق و اصولی در نظام نرم‌افزارهای مدارس است؛ سامانه‌ای که نه بر اساس شعارهای تکراری، بلکه بر پایه استانداردهای دقیق معماری وب، امنیت پایگاه داده و تعامل اثربخش بین مدرسه و خانه بنا شده است.
            </p>
          </div>
        </section>

        {/* Mission Statement */}
        <section className="py-16 px-4 max-w-5xl mx-auto">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 shadow-xs">
            <div className="flex items-center gap-3 text-brand-600 font-bold text-xs uppercase tracking-wider mb-3">
              <Sparkles className="w-4 h-4 text-amber-500" />
              دیدگاه ما در آموزش هوشمند
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight mb-6">
              نرم‌افزار مدرسه باید بار اداری را کاهش دهد، نه اینکه خود مشکلی تازه باشد.
            </h2>
            <div className="prose prose-slate max-w-none text-slate-600 text-sm sm:text-base leading-relaxed space-y-4">
              <p>
                در سامانه‌های سنتی مدیریت مدارس، معلمان و کادر مدرسه بخش عمده‌ای از زمان ارزشمند خود را صرف ثبت تکراری اطلاعات، هماهنگی‌های تلفنی یا سردرگمی در میان منوهای غیرکاربردی می‌کنند. اولیا نیز به ندرت تصویری شفاف از فرآیند یادگیری روزانه فرزندشان به دست می‌آورند.
              </p>
              <p>
                «سامانه دانا» با بازنگری اساسی در این جریان، ۶ حوزه حیاتی آموزش را در یک پلتفرم به‌هم‌پیوسته گردهم آورده است: از موتور ضدتداخل برنامه هفتگی و ثبت اتمیک حضور و غیاب تا پرتال بدون واسطه اولیا و کارتابل مشاوره‌ای دانش‌آموز ۳۶۰.
              </p>
            </div>
          </div>
        </section>

        {/* Core Principles Grid */}
        <section className="py-12 px-4 max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              ۴ اصل مهندسی سازش‌ناپذیر در معماری دانا
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-2">
              هر خط از کدهای این سیستم با رعایت دقیق این چهار اصل طراحی و بازبینی شده است:
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {principles.map((pr) => {
              const Icon = pr.icon;
              return (
                <div
                  key={pr.title}
                  className="bg-white rounded-3xl border border-slate-200/80 p-7 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`p-3 rounded-2xl border ${pr.color}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-mono font-bold text-slate-400 block" dir="ltr">
                          {pr.subtitle}
                        </span>
                        <h3 className="font-bold text-base text-slate-900 leading-snug">
                          {pr.title}
                        </h3>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {pr.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tech Stack Breakdown */}
        <section className="py-16 px-4 bg-slate-100/70 border-y border-slate-200">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                زیرساخت و فناوری‌ها
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                پشته نرم‌افزاری مدرن و توسعه‌پذیر
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-2">
                انتخاب آگاهانه ابزارها بر اساس پایداری در بلندمدت، عملکرد سریع و سازگاری با مقیاس‌های بزرگ سازمانی.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {techStack.map((stack) => {
                const SIcon = stack.icon;
                return (
                  <div
                    key={stack.category}
                    className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs"
                  >
                    <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-4">
                      <div className="p-2.5 rounded-xl bg-brand-50 text-brand-600">
                        <SIcon className="w-5 h-5" />
                      </div>
                      <h3 className="font-bold text-sm text-slate-900">
                        {stack.category}
                      </h3>
                    </div>
                    <ul className="space-y-3">
                      {stack.items.map((item) => (
                        <li key={item.name} className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <div>
                            <div className="text-xs font-bold text-slate-800 leading-tight">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                              {item.role}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-16 px-4 text-center max-w-4xl mx-auto">
          <div className="bg-gradient-to-tr from-brand-900 to-indigo-900 rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-2xl sm:text-3xl font-black mb-3 leading-tight">
                آشنایی نزدیک با تجربه کاربری «سامانه دانا»
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto mb-8 leading-relaxed">
                تمام ۷ نقش کاربری با سناریوهای واقعی در محیط دمو در دسترس هستند. بدون نیاز به ثبت‌نام یا تنظیمات اولیه، همین حالا سامانه را بررسی فرمایید.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/login"
                  className="px-6 py-3 bg-white text-brand-900 hover:bg-slate-100 text-xs font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-2"
                >
                  <span>ورود به محیط دمو</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/features"
                  className="px-6 py-3 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded-xl border border-white/15 transition flex items-center justify-center"
                >
                  <span>مشاهده جزئیات ماژول‌ها</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
