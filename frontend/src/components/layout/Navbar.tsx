'use client';
import React, { useState } from 'react';
import { useAuth } from '../../lib/auth-context';
import { translateRole } from '../../lib/utils';
import { LogOut, School, User as UserIcon, Menu, X, MessagesSquare } from 'lucide-react';
import { NotificationBell } from '../notifications/NotificationBell';
import { ChatConsultationModal } from '../chat/ChatConsultationModal';

interface NavbarProps {
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
}

export function Navbar({ onToggleMobileMenu, isMobileMenuOpen }: NavbarProps) {
  const { user, role, logout } = useAuth();
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 flex items-center justify-between shadow-xs">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          onClick={onToggleMobileMenu}
          className="p-1.5 sm:p-2 -mr-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl md:hidden transition shrink-0"
          aria-label="منوی سامانه"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20 font-black text-sm sm:text-base md:text-xl shrink-0">
            م
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-slate-800 text-xs sm:text-sm md:text-base leading-tight truncate max-w-[130px] xs:max-w-[180px] sm:max-w-none">
              «سامانه دانا» | مدیریت هوشمند مدارس
            </h1>
            <p className="text-[10px] sm:text-[11px] md:text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <School className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-brand-600 shrink-0" />
              <span className="truncate max-w-[110px] sm:max-w-xs md:max-w-none">
                {user.school?.name || (role === 'SUPER_ADMIN' ? 'پنل نظارت مرکزی کشور' : 'سامانه آموزشی')}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Chat / Consultation Button */}
        <button
          type="button"
          onClick={() => setIsChatModalOpen(true)}
          title="سامانه گفتگوی مستقیم و مشاوره آنلاین"
          className="p-1.5 sm:p-2 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition cursor-pointer relative"
        >
          <MessagesSquare className="w-5 h-5" />
        </button>

        {/* Notification Bell */}
        <NotificationBell />

        {/* User Info Capsule */}
        <div className="flex items-center gap-2 sm:gap-3 bg-slate-50 border border-slate-200/70 py-1 sm:py-1.5 px-1.5 sm:px-3 rounded-xl">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
            <UserIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-slate-800 truncate max-w-[120px]">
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
          className="p-1.5 sm:p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-transparent hover:border-rose-100 flex items-center gap-1.5 text-xs font-semibold shrink-0"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">خروج</span>
        </button>
      </div>
    </header>

    <ChatConsultationModal
      isOpen={isChatModalOpen}
      onClose={() => setIsChatModalOpen(false)}
    />
  </>
);
}
