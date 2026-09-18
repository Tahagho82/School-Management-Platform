'use client';

import React from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Layers,
  ArrowUpLeft,
} from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Col */}
          <div className="md:col-span-1 space-y-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-600 flex items-center justify-center text-white shadow-md font-black text-xl">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="text-xl font-black text-white tracking-tight">
                سامانه دانا
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              پلتفرم جامع و یکپارچه مدیریت مدارس، برنامه‌ریزی تحصیلی، ارزیابی، نظارت کلاسی و ارتباط هدفمند اولیا با مدرسه.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>طراحی بر پایه استانداردهای امنیتی SaaS ابری</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">
              بخش‌های سامانه
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  صفحه اصلی و معرفی
                </Link>
              </li>
              <li>
                <Link href="/features" className="hover:text-white transition-colors">
                  امکانات و ماژول‌ها
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  درباره سامانه و معماری
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  ورود به کارتابل
                </Link>
              </li>
            </ul>
          </div>

          {/* Roles Supported */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">
              پرسوناها و دسترسی‌ها
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>مدیر ارشد پلتفرم (Super Admin)</li>
              <li>مدیران و معاونان آموزشی مدارس</li>
              <li>دبیران و معلمان دروس</li>
              <li>مشاوران هدایت و برنامه‌ریزی تحصیلی</li>
              <li>دانش‌آموزان و درگاه اولیا</li>
            </ul>
          </div>

          {/* Security & Reliability */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">
              امنیت و پایداری
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />
                <span>تفکیک کامل و امن داده‌های هر مدرسه</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />
                <span>سطوح دسترسی متناسب با نقش هر کاربر</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />
                <span>ثبت و ممیزی رویدادهای مهم اداری و آموزشی</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />
                <span>حفظ حریم خصوصی خانواده‌ها و دسترسی امن</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            © ۲۰۲۶ سامانه دانا (نسخه ۱.۰.۱). تمامی حقوق برای سامانه مدیریت هوشمند مدارس محفوظ است.
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <Link href="/features" className="hover:text-white transition-colors">
              مشاهده تمامی قابلیت‌ها
            </Link>
            <span>•</span>
            <Link href="/login" className="hover:text-white transition-colors">
              ورود سریع کاربران
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
