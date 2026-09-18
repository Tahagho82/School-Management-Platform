'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '../../components/public/Header';
import { Footer } from '../../components/public/Footer';
import {
  Building2,
  GraduationCap,
  Sparkles,
  Calendar,
  CheckCircle2,
  Users,
  ShieldCheck,
  BookOpen,
  FileSpreadsheet,
  Clock,
  Layers,
  ArrowLeft,
  ChevronLeft,
  Search,
  Check,
  Award,
  Bell,
  Cpu,
  Lock,
} from 'lucide-react';

export default function FeaturesPage() {
  const [activeTab, setActiveTab] = useState<string>('all');

  const modules = [
    {
      id: 'admin',
      category: 'مدیریت و پیکربندی',
      title: 'مدیریت سازمانی مدرسه و ساختار تحصیلی',
      shortDesc: 'مدیریت مستقل شعب، پایه‌ها، کلاس‌ها، سهمیه‌ها و صدور مجوزهای کاربری با تفکیک کامل اطلاعات مدارس.',
      icon: Building2,
      color: 'from-blue-600 to-indigo-600',
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
      features: [
        {
          name: 'تفکیک مستقل اطلاعات مدارس',
          desc: 'حفاظت کامل از اطلاعات هر مدرسه در سطح پایگاه‌داده به طوری که هیچ کاربری به اطلاعات مدرسه دیگر دسترسی ندارد.',
        },
        {
          name: 'مدیریت کلاس‌ها، پایه‌ها و رشته‌ها',
          desc: 'تعریف ساختار آموزشی، پایه‌های تحصیلی (دهم، یازدهم، دوازدهم) و رشته‌ها با تعیین ظرفیت و سال تحصیلی جاری.',
        },
        {
          name: 'انتساب دبیران به دروس و کلاس‌ها',
          desc: 'ماتریس انتساب دقیق دبیر به کلاس و درس مشخص همراه با تعیین سرفصل و ساعات مجاز تدریس.',
        },
        {
          name: 'کنترل ظرفیت و مجوزهای کاربران',
          desc: 'پایش سقف تعداد مجاز دانش‌آموزان، دبیران و پرسنل مدرسه بر اساس مجوز فعال مدرسه.',
        },
        {
          name: 'ثبت وقایع و حسابرسی جامع رویدادها',
          desc: 'ثبت سیستمی کلیه تغییرات مهم سازمانی، ویرایش‌ها، تخصیص‌ها و ورودها با جزئیات دقیق و کاربر مجری.',
        },
      ],
      capabilities: ['تفکیک مستقل اطلاعات', 'سقف ظرفیت هوشمند', 'لاگ حسابرسی کامل', 'کنترل دسترسی متناسب با نقش'],
    },
    {
      id: 'academics',
      category: 'آموزش و آزمون',
      title: 'آموزش، بانک سوال، آزمون آنلاین و تکالیف',
      shortDesc: 'سامانه یکپارچه طراحی و برگزاری آزمون، بانک سوالات با پشتیبانی فرمول‌های علمی، ارسال تکالیف و صدور کارنامه تحصیلی.',
      icon: BookOpen,
      color: 'from-emerald-600 to-teal-600',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      features: [
        {
          name: 'بانک سوالات هوشمند با فرمول‌های علمی و ریاضی',
          desc: 'امکان تعریف سوالات چندگزینه‌ای و تشریحی با پشتیبانی از فرمول‌های ریاضی و فیزیک پیچیده و پیوست مدیا.',
        },
        {
          name: 'برگزاری آزمون‌های آنلاین زمان‌دار',
          desc: 'تعریف بازه زمانی برگزاری، محدودیت زمان پاسخگویی به دقیقه، و ثبت خودکار پاسخ‌ها با پایان زمان.',
        },
        {
          name: 'تصحیح دومرحله‌ای و ثبت بازخورد دبیر',
          desc: 'تصحیح خودکار سوالات تستی و کارتابل تصحیح دستی سوالات تشریحی همراه با ثبت نمره و پیام توضیحی دبیر.',
        },
        {
          name: 'تکالیف درسی با مهلت تحویل',
          desc: 'بارگذاری تکلیف توسط دبیر با پیوست فایل راهنما و کارتابل بارگذاری پاسخ توسط دانش‌آموز با پیگیری وضعیت تحویل.',
        },
        {
          name: 'صدور کارنامه و رتبه‌بندی کلاسی',
          desc: 'محاسبه نمره کل، درصد پاسخگویی، وضعیت قبولی و رتبه کلاسی دانش‌آموز در هر آزمون به صورت آنی.',
        },
      ],
      capabilities: ['فرمول‌های علمی و ریاضی', 'پیوست فایل و مدیا', 'تصحیح خودکار و دستی', 'محاسبه نمره و تراز'],
    },
    {
      id: 'counseling',
      category: 'مشاوره و پایش',
      title: 'هدایت تحصیلی، برنامه مطالعاتی و نمای ۳۶۰',
      shortDesc: 'پایش همه‌جانبه فرآیند یادگیری، تدوین بودجه‌بندی هفتگی و گزارش‌کار روزانه با رویکرد تربیتی حمایتی.',
      icon: GraduationCap,
      color: 'from-amber-500 to-orange-600',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      features: [
        {
          name: 'نمای دانش‌آموز ۳۶۰ (Student 360)',
          desc: 'داشبورد اختصاصی مشاور شامل تاریخچه نمرات، وضعیت آزمون‌ها، حضور و غیاب، گزارش‌کارهای هفتگی و یادداشت‌ها.',
        },
        {
          name: 'برنامه‌ریزی مطالعاتی هفتگی (Study Plans)',
          desc: 'تعریف برنامه‌های گام‌به‌گام برای هر درس با تعیین سهمیه مطالعه تستی، تشریحی و بودجه‌بندی زمانی دقیق.',
        },
        {
          name: 'ثبت آسان گزارش کار روزانه (Work Reports)',
          desc: 'فرم استاندارد و سریع برای ثبت دقایق مطالعه، تعداد تست‌های درست/نادرست و ضریب بازدهی توسط دانش‌آموز.',
        },
        {
          name: 'پایش ۳۰ روزه عملکرد با ایمنی ریاضی',
          desc: 'تحلیل آماری ساعات مطالعه و مقایسه برنامه با اجرا با فرمول‌های ایمن در برابر تقسیم بر صفر (Zero-Division Safe).',
        },
        {
          name: 'هشدارهای نظارتی حمایتی (Non-Diagnostic)',
          desc: 'شناسایی الگوهای افت تحصیلی یا فشار مفرط با ادبیات حمایتی و بدون برچسب‌گذاری روانی بر روی دانش‌آموز.',
        },
      ],
      capabilities: ['پرونده جامع ۳۶۰', 'فرمول‌های ایمن ریاضی', 'ادبیات حمایتی آموزشی', 'پایش بودجه‌بندی دروس'],
    },
    {
      id: 'scheduling',
      category: 'زمان‌بندی و تقویم',
      title: 'برنامه هفتگی، موتور ضدتداخل و تقویم یکپارچه',
      shortDesc: 'تنظیم خودکار ساعات درسی، مدیریت جلسات، و تقویم هوشمند با نمایش همزمان جلسات، آزمون‌ها و تکالیف.',
      icon: Calendar,
      color: 'from-indigo-600 to-purple-600',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      features: [
        {
          name: 'موتور تشخیص و پیشگیری تداخل سه‌بعدی',
          desc: 'کنترل خودکار عدم تداخل زمانی دبیر، کلاس درس و شماره اتاق به صورت بلادرنگ در هنگام زمان‌بندی.',
        },
        {
          name: 'مدیریت جلسات درسی (Class Sessions)',
          desc: 'تولید جلسات بر اساس برنامه هفتگی با تعیین مبحث تدریس (Topic) و یادداشت‌های هماهنگی کلاس.',
        },
        {
          name: 'تقویم ۳ رویدادی یکپارچه',
          desc: 'نمایش رویدادها در سه دسته متمایز رنگی: جلسات درسی (آبی)، آزمون‌ها (بنفش) و مهلت تکالیف (سبز).',
        },
        {
          name: 'انعطاف در نماهای تقویم',
          desc: 'مشاهده تقویم به صورت روزانه، هفتگی و ماهانه با امکان فیلتر تاریخ و ناوبری سریع در سال تحصیلی.',
        },
        {
          name: 'دقت منطقه زمانی محلی (Timezone-Safe)',
          desc: 'استفاده از الگوریتم‌های استاندارد تبدیل تاریخ محلی برای جلوگیری از خطاهای شیفت زمانی در تقویم.',
        },
      ],
      capabilities: ['موتور ضدتداخل ۳ جهته', 'تقویم ۳ رویدادی', 'تولید خودکار جلسات', 'سازگاری کامل با تقویم ملی'],
    },
    {
      id: 'attendance',
      category: 'حضور و غیاب',
      title: 'حضور و غیاب کلاسی و پایش انضباطی',
      shortDesc: 'ثبت سریع و اتمیک وضعیت کلاسی، ثبت یادداشت انضباطی و تحلیل نرخ پایداری و مشارکت دانش‌آموز.',
      icon: CheckCircle2,
      color: 'from-cyan-600 to-blue-600',
      badgeColor: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      features: [
        {
          name: 'ثبت اتمیک حضور و غیاب جلسه',
          desc: 'ثبت وضعیت تمام دانش‌آموزان کلاس با یک کلیک در دسته‌های حاضر، غایب، تأخیر و غیبت موجه.',
        },
        {
          name: 'محاسبه نرخ انضباط و حضور پایدار',
          desc: 'محاسبه دقیق درصد حضور به کل جلسات با تضمین عدم مواجهه با خطای عدم ثبت جلسه یا مقادیر صفر.',
        },
        {
          name: 'یادداشت‌های اختصاصی هر جلسه',
          desc: 'امکان ثبت یادداشت رفتاری یا ملاحظات پزشکی برای هر دانش‌آموز در هنگام ثبت حضور توسط دبیر.',
        },
        {
          name: 'پایش غیبت‌های متوالی',
          desc: 'اطلاع‌رسانی فوری به کادر مدرسه و معاون آموزشی در صورت ثبت ۲ جلسه غیبت متوالی.',
        },
        {
          name: 'تطبیق کارنامه انضباطی با نمرات تحصیلی',
          desc: 'بررسی همبستگی غیبت‌های غیرموجه با افت نمرات آزمون‌ها در گزارش‌های تحلیلی کادر اجرایی.',
        },
      ],
      capabilities: ['ثبت سریع دسته‌جمعی', 'محاسبه درصد حضور پایدار', 'ثبت یادداشت انضباطی', 'اطلاع‌رسانی بلادرنگ'],
    },
    {
      id: 'parent',
      category: 'ارتباطات و اولیا',
      title: 'پرتال اولیا و سامانه ارتباطی چندفرزند',
      shortDesc: 'دسترسی شفاف والدین به وضعیت تحصیلی، انضباطی و برنامه‌ریزی فرزندان با سوییچ آسان و امنیت کامل حریم خصوصی.',
      icon: Users,
      color: 'from-rose-600 to-pink-600',
      badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
      features: [
        {
          name: 'سوییچ یکپارچه بین فرزندان در خانواده',
          desc: 'امکان مدیریت و مشاهده وضعیت چند فرزند در پایه‌ها یا کلاس‌های مختلف با یک حساب کاربری بدون نیاز به خروج و ورود مجدد.',
        },
        {
          name: 'حفظ کامل حریم خصوصی و امنیت اطلاعات',
          desc: 'کنترل سخت‌گیرانه دسترسی که دسترسی والدین را به شکل قطعی فقط به پرونده فرزندان ثبت‌شده خودشان محدود می‌سازد.',
        },
        {
          name: 'پایش فوری وضعیت نمرات و تکالیف',
          desc: 'مشاهده آخرین نمرات آزمون‌ها، تکالیف بررسی‌شده و نظر تشویقی دبیران به تفکیک دروس.',
        },
        {
          name: 'اطلاع از غیبت‌ها و وضعیت حضور',
          desc: 'مشاهده کارنامه حضور و غیاب فرزند در هر درس به محض ثبت توسط دبیر کلاس.',
        },
        {
          name: 'اعلان‌های سیستمی و پیامکی',
          desc: 'دریافت اعلان‌های زمان‌بندی آزمون، ضرب‌الاجل تکالیف و رویدادهای تقویم آموزشی مدرسه.',
        },
      ],
      capabilities: ['سوییچ چندفرزند', 'امنیت کامل حریم خصوصی', 'شفافیت عملکردی اولیا', 'اعلان‌های بلادرنگ'],
    },
  ];

  const filteredModules = activeTab === 'all' ? modules : modules.filter((m) => m.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-brand-500 selection:text-white">
      <Header />

      <main className="flex-1">
        {/* Page Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white py-20 px-4">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(14,165,233,0.15),rgba(255,255,255,0))]"></div>
          <div className="max-w-7xl mx-auto relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/20 text-brand-300 text-xs font-semibold mb-6 backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>معماری ماژولار و قابلیت‌های عملیاتی سامانه دانا</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-4xl mx-auto">
              ۶ ستون تخصصی برای پوشش کامل <br />
              <span className="bg-gradient-to-r from-brand-300 via-sky-200 to-indigo-300 bg-clip-text text-transparent">
                نیازهای آموزشی، اجرایی و مشاوره‌ای مدارس
              </span>
            </h1>
            <p className="mt-6 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              تمام قابلیت‌های زیر در نسخه فعلی سامانه پیاده‌سازی، یکپارچه‌سازی و با صدها آزمون خودکار صحت‌سنجی شده‌اند و هم‌اکنون در محیط دمو قابل استفاده می‌باشند.
            </p>

            {/* Module Filter Tabs */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2 max-w-4xl mx-auto">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'all'
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/25'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15'
                }`}
              >
                همه ماژول‌ها (۶ بخش)
              </button>
              {modules.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setActiveTab(m.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === m.id
                      ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/25'
                      : 'bg-white/10 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {m.category}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Modules Detailed Showcase */}
        <section className="py-16 px-4 max-w-7xl mx-auto space-y-16">
          {filteredModules.map((mod, idx) => {
            const ModIcon = mod.icon;
            return (
              <div
                key={mod.id}
                id={mod.id}
                className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 shadow-xs hover:shadow-md transition-shadow"
              >
                {/* Module Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-slate-100">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${mod.color} flex items-center justify-center text-white shadow-lg shadow-brand-500/15 shrink-0`}
                    >
                      <ModIcon className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${mod.badgeColor}`}>
                          ماژول ۰{idx + 1} • {mod.category}
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        {mod.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
                        {mod.shortDesc}
                      </p>
                    </div>
                  </div>

                  {/* Capability Tags */}
                  <div className="flex flex-wrap gap-1.5 md:justify-end max-w-xs">
                    {mod.capabilities.map((cap) => (
                      <span
                        key={cap}
                        className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg"
                      >
                        ✓ {cap}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Module Features Grid */}
                <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {mod.features.map((feat, fIdx) => (
                    <div
                      key={feat.name}
                      className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/60 hover:bg-slate-50 hover:border-brand-200 transition-colors flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-brand-600 font-black text-xs shrink-0 shadow-xs">
                            {fIdx + 1}
                          </div>
                          <h3 className="font-bold text-sm text-slate-800 leading-snug">
                            {feat.name}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed mt-2">
                          {feat.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        {/* Engineering Reliability Banner */}
        <section className="py-16 px-4 bg-slate-900 text-white">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold text-brand-400 uppercase tracking-wider">
                کیفیت فنی و پایداری سازمانی
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-2 mb-4 leading-tight">
                پلتفرمی مهندسی‌شده با استانداردهای مدرن وب و امنیت داده‌ها
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                تمام ۶ ماژول فوق به صورت هم‌افزا با معماری ماژولار در بک‌اند و فرانت‌اند کار می‌کنند. هیچ عملیاتی بدون احراز هویت توکن، کنترل دقیق مجوزها و لاگ حسابرسی انجام نمی‌شود.
              </p>

              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-3 bg-white/5 p-4 rounded-2xl border border-white/10">
                  <Lock className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-white">کنترل دسترسی نقشی (RBAC)</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">تفکیک قطعی دسترسی در سطح ۷ نقش کاربری با گارد NestJS.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 bg-white/5 p-4 rounded-2xl border border-white/10">
                  <Cpu className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-white">ایمنی تقسیم بر صفر</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">محاسبه بدون خطای میانگین‌ها و نرخ‌های انضباط در داده‌های خالی.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-gradient-to-br from-brand-900/60 to-slate-800/80 border border-brand-500/30 rounded-3xl p-8 text-center backdrop-blur-md">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-500/20 text-brand-300 flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-amber-300" />
              </div>
              <h3 className="text-lg font-black text-white mb-2">
                آماده بررسی محیط واقعی سامانه هستید؟
              </h3>
              <p className="text-xs text-slate-300 mb-6 leading-relaxed">
                می‌توانید با حساب‌های آزمایشی آماده از پیش تعریف‌شده، تمام نقش‌ها را از نزدیک بررسی و ارزیابی نمایید.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/login"
                  className="px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-brand-500/25 transition flex items-center justify-center gap-2"
                >
                  <span>ورود با نقش‌های آزمایشی</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/about"
                  className="px-6 py-3 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded-xl border border-white/15 transition flex items-center justify-center"
                >
                  <span>درباره معماری فنی</span>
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
