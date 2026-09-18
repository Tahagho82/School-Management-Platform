'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth-context';
import {
  GraduationCap,
  Menu,
  X,
  ArrowLeft,
  LayoutDashboard,
  Shield,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';

export function Header() {
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-brand-700 flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-slate-900 tracking-tight">
                سامانه دانا
              </span>
              <span className="text-[10px] bg-brand-50 text-brand-700 font-bold px-2 py-0.5 rounded-full border border-brand-200">
                نسخه ابری
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              مدیریت هوشمند مدارس
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-7 text-xs font-bold text-slate-600">
          <Link
            href="/"
            className="hover:text-brand-600 transition-colors py-1"
          >
            خانه
          </Link>
          <Link
            href="/features"
            className="hover:text-brand-600 transition-colors py-1"
          >
            امکانات
          </Link>
          <Link
            href="/#roles"
            className="hover:text-brand-600 transition-colors py-1"
          >
            راهکارها
          </Link>
          <Link
            href="/about"
            className="hover:text-brand-600 transition-colors py-1"
          >
            درباره سامانه
          </Link>
        </nav>

        {/* Action Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="px-4 py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm shadow-brand-500/20 flex items-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>ورود به میز کار</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 text-slate-700 hover:text-brand-600 hover:bg-slate-100 rounded-xl text-xs font-bold transition"
              >
                مشاهده نسخه نمایشی
              </Link>
              <Link
                href="/login"
                className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition shadow-sm shadow-brand-500/25 flex items-center gap-2"
              >
                <span>ورود به سامانه</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl md:hidden transition"
          aria-label="منوی اصلی"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-5 py-5 space-y-4 shadow-xl">
          <nav className="flex flex-col space-y-2 text-sm font-bold text-slate-700">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 px-3 rounded-xl hover:bg-slate-50 hover:text-brand-600 transition flex items-center gap-2.5"
            >
              <GraduationCap className="w-4 h-4 text-brand-600" />
              <span>خانه</span>
            </Link>
            <Link
              href="/features"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 px-3 rounded-xl hover:bg-slate-50 hover:text-brand-600 transition flex items-center gap-2.5"
            >
              <Layers className="w-4 h-4 text-brand-600" />
              <span>امکانات</span>
            </Link>
            <Link
              href="/#roles"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 px-3 rounded-xl hover:bg-slate-50 hover:text-brand-600 transition flex items-center gap-2.5"
            >
              <Sparkles className="w-4 h-4 text-brand-600" />
              <span>راهکارها</span>
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 px-3 rounded-xl hover:bg-slate-50 hover:text-brand-600 transition flex items-center gap-2.5"
            >
              <Info className="w-4 h-4 text-brand-600" />
              <span>درباره سامانه</span>
            </Link>
          </nav>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>ورود به میز کار</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                >
                  <span>مشاهده نسخه نمایشی</span>
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                >
                  <span>ورود به سامانه</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
