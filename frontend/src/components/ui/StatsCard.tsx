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
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
  }[color];

  return (
    <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow transition-shadow flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-medium text-slate-500 mb-1 truncate">{title}</p>
        <h4 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">{value}</h4>
        {subtitle && <p className="text-[11px] sm:text-xs text-slate-400 mt-1 truncate">{subtitle}</p>}
      </div>
      <div className={`p-2.5 sm:p-3 rounded-xl border ${colorMap} shrink-0`}>{icon}</div>
    </div>
  );
}
