import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'امکانات سامانه دانا',
  description: 'آشنایی جامع با امکانات و ماژول‌های سامانه دانا: مدیریت مدرسه، آموزش، آزمون‌ها، مشاوره، برنامه‌ریزی، حضور و غیاب، اولیا و گزارش‌ها',
};

export default function FeaturesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
