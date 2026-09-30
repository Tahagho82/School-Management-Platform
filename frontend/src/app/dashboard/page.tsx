'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { SuperAdminView } from '../../components/dashboard/SuperAdminView';
import { SchoolAdminView } from '../../components/dashboard/SchoolAdminView';
import { VicePrincipalView } from '../../components/dashboard/VicePrincipalView';
import { TeacherView } from '../../components/dashboard/TeacherView';
import { CounselorView } from '../../components/dashboard/CounselorView';
import { StudentView } from '../../components/dashboard/StudentView';
import { ParentView } from '../../components/dashboard/ParentView';
import { translateRole } from '../../lib/utils';
import { Shield, Sparkles, Building, UserCheck } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { user, role, isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-slate-500 font-medium">در حال بارگذاری میز کار...</p>
        </div>
      </div>
    );
  }

  const renderRoleDashboard = () => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <SuperAdminView activeTab={activeTab} onTabChange={setActiveTab} />;
      case 'SCHOOL_ADMIN':
        return <SchoolAdminView activeTab={activeTab} onTabChange={setActiveTab} />;
      case 'VICE_PRINCIPAL':
        return <VicePrincipalView activeTab={activeTab} onTabChange={setActiveTab} />;
      case 'TEACHER':
        return <TeacherView activeTab={activeTab} onTabChange={setActiveTab} />;
      case 'COUNSELOR':
        return <CounselorView activeTab={activeTab} onTabChange={setActiveTab} />;
      case 'STUDENT':
        return <StudentView activeTab={activeTab} onTabChange={setActiveTab} />;
      case 'PARENT':
        return <ParentView activeTab={activeTab} onTabChange={setActiveTab} />;
      default:
        return <div>نقش کاربری ناشناخته است</div>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/80 flex flex-col font-sans">
      <Navbar
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        isMobileMenuOpen={isMobileMenuOpen}
      />

      <div className="flex flex-1 items-start">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        <main className="flex-1 p-3 sm:p-4 md:p-6 max-w-7xl mx-auto w-full space-y-4 sm:space-y-6 overflow-x-hidden">
          {/* Welcome Greeting Banner */}
          <div className="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 rounded-3xl p-4 sm:p-6 text-white shadow-lg shadow-brand-500/10 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-brand-200 text-xs font-semibold">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>خوش آمدید به کارتابل هوشمند سامانه</span>
              </div>
              <h2 className="text-lg sm:text-xl md:text-2xl font-black tracking-tight">
                سلام، {user.firstName} {user.lastName}
              </h2>
              <p className="text-[11px] sm:text-xs text-brand-100 max-w-xl">
                شما با نقش <span className="font-bold text-white underline underline-offset-4">{translateRole(role || undefined)}</span> در سامانه فعال هستید.
                {user.school && ` (${user.school.name})`}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl border border-white/20 text-[11px] sm:text-xs font-medium text-brand-100">
              سال تحصیلی ۱۴۰۴ - ۱۴۰۵ • سامانه دانا
            </div>
          </div>

          {/* Role specific active view */}
          {renderRoleDashboard()}
        </main>
      </div>
    </div>
  );
}
