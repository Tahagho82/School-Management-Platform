import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  subtitle?: string;
  color?: 'blue' | 'emerald' | 'amber' | 'purple' | 'rose' | 'indigo';
}

export function StatsCard({ title, value, icon, subtitle, color = 'blue' }: StatsCardProps) {
  const colorMap = {
    blue: 'bg-brand-50 text-brand-700 border-brand-200',
    emerald: 'bg-[#F0F7F2] text-[#4F8A63] border-[#C5D9CC]',
    amber: 'bg-[#FDF8ED] text-[#C89B52] border-[#F0E4C8]',
    purple: 'bg-[#F4F1F7] text-[#6E5C88] border-[#E2DCE9]',
    rose: 'bg-[#FDF2F2] text-[#B85C5C] border-[#F2D7D7]',
    indigo: 'bg-brand-100 text-brand-800 border-brand-200',
  }[color];

  return (
    <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-[#DDE4DC] shadow-nature-sm hover:shadow-nature-md transition-shadow flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-medium text-[#7C877F] mb-1 truncate">{title}</p>
        <h4 className="text-xl sm:text-2xl font-extrabold text-[#26332C] tracking-tight">{value}</h4>
        {subtitle && <p className="text-[11px] sm:text-xs text-[#7C877F] mt-1 truncate">{subtitle}</p>}
      </div>
      <div className={`p-2.5 sm:p-3 rounded-xl border ${colorMap} shrink-0`}>{icon}</div>
    </div>
  );
}
