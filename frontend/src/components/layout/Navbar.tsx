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
    <header className="sticky top-0 z-30 bg-[#FAFBF7]/90 backdrop-blur-md border-b border-[#DDE4DC] px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 flex items-center justify-between shadow-nature-sm">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          onClick={onToggleMobileMenu}
          className="p-1.5 sm:p-2 -mr-1 text-[#26332C] hover:text-[#14251E] hover:bg-[#EEF2EA] rounded-xl md:hidden transition shrink-0 cursor-pointer"
          aria-label="منوی سامانه"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-tr from-brand-700 to-brand-600 flex items-center justify-center text-white shadow-md shadow-brand-700/20 font-black text-sm sm:text-base md:text-xl shrink-0">
            د
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-[#26332C] text-xs sm:text-sm md:text-base leading-tight truncate max-w-[130px] xs:max-w-[180px] sm:max-w-none">
              «سامانه دانا» | مدیریت هوشمند مدارس
            </h1>
            <p className="text-[10px] sm:text-[11px] md:text-xs text-[#7C877F] flex items-center gap-1 mt-0.5">
              <School className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-brand-600 shrink-0" />
              <span className="truncate max-w-[110px] sm:max-w-xs md:max-w-none">
                {user.school?.name || (role === 'SUPER_ADMIN' ? 'پنل نظارت مرکزی کشور' : 'سامانه آموزشی')}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Notification Bell */}
        <NotificationBell />

        {/* User Info Capsule */}
        <div className="flex items-center gap-2 sm:gap-3 bg-[#EEF2EA]/80 border border-[#DDE4DC] py-1 sm:py-1.5 px-1.5 sm:px-3 rounded-xl">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
            <UserIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-[#26332C] truncate max-w-[120px]">
              {user.firstName} {user.lastName}
            </div>
            <div className="text-[11px] text-brand-700 font-semibold">
              {translateRole(role || undefined)}
            </div>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={logout}
          title="خروج از حساب کاربری"
          className="p-1.5 sm:p-2 text-[#7C877F] hover:text-[#B85C5C] hover:bg-[#FDF2F2] rounded-xl transition border border-transparent hover:border-red-100 flex items-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">خروج</span>
        </button>
      </div>
    </header>
  );
}
