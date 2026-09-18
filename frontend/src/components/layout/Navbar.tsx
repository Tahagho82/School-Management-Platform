'use client';

import React from 'react';
import { useAuth } from '../../lib/auth-context';
import { translateRole } from '../../lib/utils';
import { LogOut, School, User as UserIcon, Menu, X } from 'lucide-react';
import { NotificationBell } from '../notifications/NotificationBell';

interface NavbarProps {
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export function Navbar({ onToggleMobileMenu, isMobileMenuOpen }: NavbarProps) {
  const { user, role, logout } = useAuth();

  if (!user) return null;

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 md:px-6 py-3 flex items-center justify-between shadow-xs">
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          onClick={onToggleMobileMenu}
          className="p-2 -mr-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl md:hidden transition"
          aria-label="منوی سامانه"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20 font-black text-lg md:text-xl shrink-0">
            م
          </div>
          <div>
            <h1 className="font-bold text-slate-800 text-sm md:text-base leading-tight">
              «سامانه دانا» | مدیریت هوشمند مدارس
            </h1>
            <p className="text-[11px] md:text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <School className="w-3.5 h-3.5 text-brand-600 shrink-0" />
              <span className="truncate max-w-[160px] sm:max-w-xs md:max-w-none">
                {user.school?.name || (role === 'SUPER_ADMIN' ? 'پنل نظارت مرکزی کشور' : 'سامانه آموزشی')}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <NotificationBell />

        {/* User Info Capsule */}
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/70 py-1.5 px-3 rounded-xl">
          <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-sm">
            <UserIcon className="w-4 h-4" />
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-slate-800">
              {user.firstName} {user.lastName}
            </div>
            <div className="text-[11px] text-brand-600 font-medium">
              {translateRole(role || undefined)}
            </div>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={logout}
          title="خروج از حساب کاربری"
          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-transparent hover:border-rose-100 flex items-center gap-1.5 text-xs font-semibold"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">خروج</span>
        </button>
      </div>
    </header>
  );
}
