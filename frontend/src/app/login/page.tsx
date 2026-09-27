'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';
import Link from 'next/link';
import {
  Lock,
  User,
  Shield,
  School,
  GraduationCap,
  Sparkles,
  ArrowLeft,
  AlertCircle,
  Briefcase,
  UserCheck,
  Eye,
  EyeOff,
  Users,
  ChevronRight,
  Clock,
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingSeconds, setLoadingSeconds] = useState(0);

  useEffect(() => {
    let interval: any;
    if (loading) {
      setLoadingSeconds(0);
      interval = setInterval(() => {
        setLoadingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setLoadingSeconds(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!username || !password) {
      setError('لطفاً نام کاربری و کلمه عبور را وارد نمایید');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await login(username, password);
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message || 'خطا در برقراری ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoUser: string) => {
    setUsername(demoUser);
    setPassword('Password123!');
    setError(null);
    setLoading(true);
    try {
      await login(demoUser, 'Password123!');
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message || 'خطا در ورود سریع');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    {
      role: 'SUPER_ADMIN',
      title: 'مدیر ارشد سامانه',
      username: 'superadmin',
      desc: 'دسترسی کامل، مدیریت مدارس، سهمیه‌ها و صدور لایسنس',
      icon: Shield,
      color: 'border-[#CADCE6] bg-[#F0F6F9] text-[#345363] hover:bg-[#E4EFF5] hover:border-[#B5CFDD]',
    },
    {
      role: 'SCHOOL_ADMIN',
      title: 'مدیر مدرسه',
      username: 'schooladmin',
      desc: 'مدیریت ساختار، کلاس‌ها، دبیران، تسک‌ها و کنترل مدرسه',
      icon: School,
      color: 'border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100 hover:border-brand-300',
    },
    {
      role: 'VICE_PRINCIPAL',
      title: 'معاون آموزشی',
      username: 'viceprincipal',
      desc: 'نظارت بر کلاس‌ها، پایش روزانه و کارتابل پیگیری تسک‌ها',
      icon: Briefcase,
      color: 'border-[#C5D9CC] bg-[#F2F6F3] text-[#2C533A] hover:bg-[#E2ECE5] hover:border-[#A8C5B3]',
    },
    {
      role: 'TEACHER',
      title: 'دبیر',
      username: 'teacher',
      desc: 'ثبت حضور و غیاب، برنامه هفتگی، نمره‌دهی آزمون و تکالیف',
      icon: UserCheck,
      color: 'border-[#C5D9CC] bg-[#F0F7F2] text-[#2C533A] hover:bg-[#E2ECE5] hover:border-[#A8C5B3]',
    },
    {
      role: 'COUNSELOR',
      title: 'مشاور',
      username: 'counselor',
      desc: 'پرونده ۳۶۰ درجه، برنامه‌ریزی مطالعاتی و گزارش کارها',
      icon: GraduationCap,
      color: 'border-[#F0E4C8] bg-[#FDF8ED] text-[#856128] hover:bg-[#FAEFD9] hover:border-[#E5D2A8]',
    },
    {
      role: 'STUDENT',
      title: 'دانش‌آموز',
      username: 'student',
      desc: 'برنامه روزانه، ثبت سریع گزارش کار، تکالیف و تقویم',
      icon: Sparkles,
      color: 'border-[#DDE4DC] bg-[#EEF2EA] text-[#26332C] hover:bg-[#E2ECE5] hover:border-[#C5D9CC]',
    },
    {
      role: 'PARENT',
      title: 'والدین',
      username: 'parent',
      desc: 'پرتال اولیا، سوییچ بین فرزندان، وضعیت انضباطی و نمرات',
      icon: Users,
      color: 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 hover:border-brand-300',
    },
  ];

  const isDemoMode =
    process.env.NEXT_PUBLIC_DEMO_MODE === 'true' ||
    process.env.NEXT_PUBLIC_DEMO_MODE === undefined ||
    process.env.NODE_ENV !== 'production';

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#14251E] via-[#1B3028] to-[#14251E] flex items-center justify-center p-4 selection:bg-brand-600 selection:text-white py-8">
      <div className="w-full max-w-5xl">
        {/* Return to Home Link & Demo Mode Tag */}
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E2ECE5] hover:text-white transition bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 rounded-xl backdrop-blur-xs shadow-xs"
          >
            <ChevronRight className="w-4 h-4" />
            <span>بازگشت به صفحه اصلی</span>
          </Link>

          {isDemoMode && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#C89B52]/20 border border-[#C89B52]/40 text-[#FDF8ED] text-xs font-bold backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#E5BF77]" />
              <span>نسخه نمایشی سامانه دانا</span>
            </div>
          )}
        </div>

        <div className={`grid ${isDemoMode ? 'md:grid-cols-12' : 'max-w-md mx-auto'} gap-8 items-start`}>
          {/* Left / Main Login Form */}
          <div className={`${isDemoMode ? 'md:col-span-5' : 'w-full'} bg-white rounded-3xl p-5 sm:p-8 shadow-2xl border border-[#DDE4DC]`}>
            <div className="mb-6 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-brand-700 to-brand-600 flex items-center justify-center text-white shadow-lg shadow-brand-950/20 font-black text-2xl mb-3">
                د
              </div>
              <h2 className="text-2xl font-black text-[#26332C] tracking-tight">
                ورود به «سامانه دانا»
              </h2>
              <p className="text-xs text-[#7C877F] mt-1">
                پلتفرم جامع مدیریت هوشمند، آموزش و مشاوره مدارس
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 bg-[#FDF2F2] border border-[#F2D7D7] rounded-xl text-xs text-[#8E3B3B] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#B85C5C] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#46534B] mb-1.5">
                  نام کاربری یا ایمیل
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#7C877F] absolute right-3.5 top-3.5 pointer-events-none" />
                  <input
                    type="text"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="superadmin / student / ..."
                    className="w-full pr-10 pl-4 py-2.5 bg-[#FAFBF7] border border-[#DDE4DC] rounded-xl text-sm text-[#26332C] focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition text-left"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#46534B] mb-1.5">
                  کلمه عبور
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7C877F] absolute right-3.5 top-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pr-10 pl-11 py-2.5 bg-[#FAFBF7] border border-[#DDE4DC] rounded-xl text-sm text-[#26332C] focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-2.5 p-1 text-[#7C877F] hover:text-[#26332C] rounded-md transition cursor-pointer"
                    aria-label={showPassword ? 'پنهان کردن کلمه عبور' : 'نمایش کلمه عبور'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 bg-gradient-to-r from-brand-700 to-brand-600 hover:from-brand-800 hover:to-brand-700 text-white font-bold rounded-xl shadow-lg shadow-brand-950/20 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-70 cursor-pointer"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>در حال بررسی مشخصات...</span>
                  </div>
                ) : (
                  <>
                    <span>ورود به سامانه</span>
                    <ArrowLeft className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Loading notification */}
              {loading && loadingSeconds >= 2 && (
                <div className="mt-3 p-3 bg-brand-50 border border-brand-200 rounded-xl text-[11px] text-brand-900 animate-pulse flex flex-col gap-1 text-center">
                  <div className="flex items-center justify-center gap-1.5 font-bold text-brand-800">
                    <Clock className="w-3.5 h-3.5 text-brand-600 animate-spin" />
                    <span>در حال ارتباط با سرور ({loadingSeconds} ثانیه)...</span>
                  </div>
                  <p className="text-[10px] text-brand-700 leading-normal">
                    {loadingSeconds > 10
                      ? 'سرور در حال راه‌اندازی است؛ لطفاً چند لحظه شکیبا باشید...'
                      : 'در حال ارسال درخواست و اعتبارسنجی نشست...'}
                  </p>
                </div>
              )}
            </form>

            <div className="mt-6 pt-5 border-t border-[#DDE4DC] text-center">
              <p className="text-[11px] text-[#7C877F] leading-relaxed">
                {isDemoMode
                  ? 'محیط نسخه نمایشی فعال است؛ می‌توانید با کلیک بر روی نقش‌های روبه‌رو مستقیماً وارد شوید.'
                  : 'دسترسی به سامانه منحصراً با نام کاربری و گذرواژه معتبر صادرشده توسط مدیریت مدرسه امکان‌پذیر است.'}
              </p>
            </div>
          </div>

          {/* Right / Fast Demo Accounts Section */}
          {isDemoMode && (
            <div className="md:col-span-7 bg-[#1E372C]/80 backdrop-blur-xl border border-[#2B4B3D] rounded-3xl p-5 sm:p-7 text-white shadow-2xl">
              <div className="flex items-center gap-2 mb-2 text-[#A8C5B3] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-[#C89B52]" />
                ورود سریع جهت ارزیابی و دمو
              </div>
              <h3 className="text-xl font-black text-white mb-2">
                مشاهده سامانه با نقش‌های مختلف
              </h3>
              <p className="text-xs text-[#C5D9CC] mb-6 leading-relaxed">
                جهت سهولت بررسی عملکرد سامانه در جلسه معارفه یا ارزیابی مدیران، با کلیک روی هر کارت مستقیماً وارد میز کار همان نقش می‌شوید:
              </p>

              <div className="grid sm:grid-cols-2 gap-3">
                {demoAccounts.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.username}
                      onClick={() => handleQuickDemo(item.username)}
                      disabled={loading}
                      className={`text-right p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between ${item.color} shadow-sm group hover:scale-[1.02]`}
                    >
                      <div className="flex items-start justify-between w-full mb-2">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-xl bg-white shadow-xs text-[#26332C]">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-xs leading-tight text-[#26332C]">{item.title}</div>
                            <div className="text-[11px] font-medium text-[#7C877F] mt-0.5">نقش: {item.role}</div>
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-[#46534B] leading-snug line-clamp-2">
                        {item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
