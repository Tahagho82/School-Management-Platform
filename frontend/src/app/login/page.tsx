'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';
import { getApiBaseUrl, setCustomApiUrl, isLocalhostApiOnRemoteHost } from '../../lib/api';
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
  Settings,
  Check,
  RefreshCw,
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

  // Server Configuration & Diagnostics
  const [isServerConfigOpen, setIsServerConfigOpen] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState('');
  const [serverTestStatus, setServerTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [serverTestMsg, setServerTestMsg] = useState('');
  const [isLocalhostWarning, setIsLocalhostWarning] = useState(false);

  useEffect(() => {
    setIsLocalhostWarning(isLocalhostApiOnRemoteHost());
    setServerUrlInput(getApiBaseUrl());
  }, []);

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

  const handleTestAndSaveServer = async () => {
    if (!serverUrlInput.trim()) {
      setServerTestStatus('error');
      setServerTestMsg('لطفاً آدرس معتبر وارد فرمایید');
      return;
    }
    setServerTestStatus('testing');
    setServerTestMsg('در حال آزمون ارتباط با سرور...');
    try {
      let clean = serverUrlInput.trim().replace(/\/+$/, '');
      const healthEndpoint = clean.endsWith('/api') ? `${clean}/health` : `${clean}/api/health`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(healthEndpoint, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        setCustomApiUrl(clean);
        setIsLocalhostWarning(isLocalhostApiOnRemoteHost());
        setServerTestStatus('success');
        setServerTestMsg('اتصال با موفقیت برقرار شد و آدرس ذخیره گردید.');
        setError(null);
      } else {
        setServerTestStatus('error');
        setServerTestMsg(`سرور با کد خطای ${res.status} پاسخ داد.`);
      }
    } catch (e: any) {
      setServerTestStatus('error');
      setServerTestMsg('عدم پاسخ‌گویی سرور. لطفاً از روشن بودن سرور و فعال بودن HTTPS اطمینان حاصل کنید.');
    }
  };

  const handleResetServerUrl = () => {
    setCustomApiUrl(null);
    setServerUrlInput(getApiBaseUrl());
    setIsLocalhostWarning(isLocalhostApiOnRemoteHost());
    setServerTestStatus('idle');
    setServerTestMsg('');
  };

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
      router.push('/dashboard');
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
      router.push('/dashboard');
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
      color: 'border-purple-200 bg-purple-50/70 text-purple-700 hover:bg-purple-100/80 hover:border-purple-300',
    },
    {
      role: 'SCHOOL_ADMIN',
      title: 'مدیر مدرسه',
      username: 'schooladmin',
      desc: 'مدیریت ساختار، کلاس‌ها، دبیران، تسک‌ها و کنترل مدرسه',
      icon: School,
      color: 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100/80 hover:border-blue-300',
    },
    {
      role: 'VICE_PRINCIPAL',
      title: 'معاون آموزشی',
      username: 'viceprincipal',
      desc: 'نظارت بر کلاس‌ها، پایش روزانه و کارتابل پیگیری تسک‌ها',
      icon: Briefcase,
      color: 'border-cyan-200 bg-cyan-50/70 text-cyan-700 hover:bg-cyan-100/80 hover:border-cyan-300',
    },
    {
      role: 'TEACHER',
      title: 'دبیر',
      username: 'teacher',
      desc: 'ثبت حضور و غیاب، برنامه هفتگی، نمره‌دهی آزمون و تکالیف',
      icon: UserCheck,
      color: 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100/80 hover:border-emerald-300',
    },
    {
      role: 'COUNSELOR',
      title: 'مشاور',
      username: 'counselor',
      desc: 'پرونده ۳۶۰ درجه، برنامه‌ریزی مطالعاتی و گزارش کارها',
      icon: GraduationCap,
      color: 'border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100/80 hover:border-amber-300',
    },
    {
      role: 'STUDENT',
      title: 'دانش‌آموز',
      username: 'student',
      desc: 'برنامه روزانه، ثبت سریع گزارش کار، تکالیف و تقویم',
      icon: Sparkles,
      color: 'border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100/80 hover:border-rose-300',
    },
    {
      role: 'PARENT',
      title: 'والدین',
      username: 'parent',
      desc: 'پرتال اولیا، سوییچ بین فرزندان، وضعیت انضباطی و نمرات',
      icon: Users,
      color: 'border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100/80 hover:border-indigo-300',
    },
  ];

  const isDemoMode =
    process.env.NEXT_PUBLIC_DEMO_MODE === 'true' ||
    process.env.NEXT_PUBLIC_DEMO_MODE === undefined ||
    process.env.NODE_ENV !== 'production';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-brand-950 to-slate-900 flex items-center justify-center p-4 selection:bg-brand-500 selection:text-white py-8">
      <div className="w-full max-w-5xl">
        {/* Return to Home Link & Demo Mode Tag */}
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition bg-white/10 hover:bg-white/15 border border-white/10 px-3 py-1.5 rounded-xl backdrop-blur-xs shadow-xs"
          >
            <ChevronRight className="w-4 h-4" />
            <span>بازگشت به صفحه اصلی</span>
          </Link>

          {isDemoMode && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>نسخه نمایشی سامانه دانا</span>
            </div>
          )}
        </div>

        <div className={`grid ${isDemoMode ? 'md:grid-cols-12' : 'max-w-md mx-auto'} gap-8 items-start`}>
          {/* Left / Main Login Form */}
          <div className={`${isDemoMode ? 'md:col-span-5' : 'w-full'} bg-white/95 backdrop-blur-md rounded-3xl p-8 shadow-2xl border border-white/20`}>
            <div className="mb-6 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-brand-500/30 font-black text-2xl mb-3">
                م
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                ورود به «سامانه دانا»
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                پلتفرم جامع مدیریت هوشمند، آموزش و مشاوره مدارس
              </p>
            </div>

            {isLocalhostWarning && (
              <div className="mb-5 p-3.5 bg-amber-50 border border-amber-300 rounded-2xl text-xs text-amber-900 flex flex-col gap-2 shadow-xs">
                <div className="flex items-center gap-2 font-bold text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>آدرس سرور تنظیم نشده است (اتصال به localhost)</span>
                </div>
                <p className="text-[11px] text-amber-700 leading-relaxed">
                  سامانه روی دامنه اینترنتی در حال اجراست اما تلاش می‌کند به <code>localhost:4000</code> متصل شود. می‌توانید با کلیک بر روی دکمه زیر، آدرس آنلاین بک‌اند را وارد نمایید.
                </p>
                <button
                  type="button"
                  onClick={() => setIsServerConfigOpen(true)}
                  className="self-start text-[11px] font-bold text-brand-700 hover:text-brand-900 underline cursor-pointer"
                >
                  تنظیم دستی آدرس سرور (Backend URL)
                </button>
              </div>
            )}

            {error && (
              <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  نام کاربری یا ایمیل
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                  <input
                    type="text"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="superadmin / student / ..."
                    className="w-full pr-10 pl-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition text-left"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  کلمه عبور
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pr-10 pl-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-md transition"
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
                className="w-full mt-2 py-3 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-70 cursor-pointer"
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

              {/* Cold Start / Loading timer notification */}
              {loading && loadingSeconds >= 2 && (
                <div className="mt-3 p-3 bg-blue-50/90 border border-blue-200 rounded-xl text-[11px] text-blue-900 animate-pulse flex flex-col gap-1 text-center">
                  <div className="flex items-center justify-center gap-1.5 font-bold text-blue-800">
                    <Clock className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                    <span>در حال ارتباط با سرور ابری ({loadingSeconds} ثانیه)...</span>
                  </div>
                  <p className="text-[10px] text-blue-700 leading-normal">
                    {loadingSeconds > 10
                      ? 'در پلن رایگان Render، در صورت عدم استفاده سرور به حالت Sleep می‌رود و راه‌اندازی اولیه ممکن است تا ۵۰ ثانیه زمان ببرد. لطفاً منتظر بمانید.'
                      : 'در حال ارسال درخواست و اعتبارسنجی نشست...'}
                  </p>
                </div>
              )}
            </form>

            {/* Server Configuration Drawer / Accordion */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <button
                  type="button"
                  onClick={() => setIsServerConfigOpen(!isServerConfigOpen)}
                  className="flex items-center gap-1 hover:text-slate-600 transition cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>{isServerConfigOpen ? 'بستن تنظیمات سرور' : 'تنظیم آدرس سرور (API URL)'}</span>
                </button>
                <span className="text-[10px] text-slate-400 truncate max-w-[160px]" dir="ltr">
                  {serverUrlInput}
                </span>
              </div>

              {isServerConfigOpen && (
                <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      آدرس سرور بک‌اند (Backend URL):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={serverUrlInput}
                      onChange={(e) => setServerUrlInput(e.target.value)}
                      placeholder="https://your-backend.onrender.com/api"
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTestAndSaveServer}
                      disabled={serverTestStatus === 'testing'}
                      className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-bold text-[11px] transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {serverTestStatus === 'testing' ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Check className="w-3 h-3" />
                      )}
                      <span>ذخیره و تست اتصال</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetServerUrl}
                      className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-[11px] transition cursor-pointer"
                    >
                      پیش‌فرض
                    </button>
                  </div>

                  {serverTestMsg && (
                    <div
                      className={`p-2 rounded-lg text-[11px] leading-relaxed ${
                        serverTestStatus === 'success'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {serverTestMsg}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 text-center">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {isDemoMode
                  ? 'محیط نسخه نمایشی فعال است؛ می‌توانید با کلیک بر روی نقش‌های روبه‌رو مستقیماً وارد شوید.'
                  : 'دسترسی به سامانه منحصراً با نام کاربری و گذرواژه معتبر صادرشده توسط مدیریت مدرسه امکان‌پذیر است.'}
              </p>
            </div>
          </div>

          {/* Right / Fast Demo Accounts Section (Shown only when in Demo mode) */}
          {isDemoMode && (
            <div className="md:col-span-7 bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-7 text-white shadow-2xl">
              <div className="flex items-center gap-2 mb-2 text-brand-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-400" />
                ورود سریع جهت ارزیابی و دمو
              </div>
              <h3 className="text-xl font-black text-white mb-2">
                مشاهده سامانه با نقش‌های مختلف
              </h3>
              <p className="text-xs text-slate-300 mb-6 leading-relaxed">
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
                          <div className="p-2 rounded-xl bg-white shadow-xs text-slate-800">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-xs leading-tight text-slate-900">{item.title}</div>
                            <div className="text-[11px] font-medium text-slate-500 mt-0.5">نقش: {item.role}</div>
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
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
