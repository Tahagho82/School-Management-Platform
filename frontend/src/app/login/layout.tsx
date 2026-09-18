import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ورود به سامانه دانا',
  description: 'درگاه ورود امن کاربران، کادر آموزشی، مشاوران، دانش‌آموزان و اولیای سامانه دانا',
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
