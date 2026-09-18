import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'درباره سامانه دانا',
  description: 'مأموریت، رویکردها، استانداردها و داستان شکل‌گیری سامانه دانا جهت مدیریت یکپارچه و هوشمند مدارس',
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
