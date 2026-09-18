import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../lib/auth-context';
import { ToastProvider } from '../components/ui/Toast';

export const metadata: Metadata = {
  title: {
    default: 'سامانه دانا — مدیریت هوشمند مدارس',
    template: '%s | سامانه دانا',
  },
  description: 'سامانه جامع و ابری مدیریت هوشمند مدارس، برنامه‌ریزی آموزشی، ارزشیابی، حضور و غیاب و پرونده ۳۶۰ درجه دانش‌آموزان',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
