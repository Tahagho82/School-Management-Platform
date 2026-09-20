'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar as CalendarIcon, Clock, ChevronRight, ChevronLeft, X } from 'lucide-react';
import {
  PERSIAN_MONTH_NAMES,
  PERSIAN_DAY_NAMES,
  jalaliToGregorian,
  gregorianToJalali,
  getJalaliMonthDays,
  toPersianDigits,
  toEnglishDigits,
} from '../../lib/utils';

export interface PersianDatePickerProps {
  value?: string; // Gregorian ISO string "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm"
  onChange: (isoValue: string) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  includeTime?: boolean;
  minDate?: string;
  maxDate?: string;
}

export function PersianDatePicker({
  value,
  onChange,
  label,
  placeholder = 'انتخاب تاریخ شمسی...',
  required = false,
  disabled = false,
  className = '',
  includeTime = false,
}: PersianDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse current value into Jalali year, month, day, hours, minutes
  const parsedValue = useMemo(() => {
    if (!value) return null;
    try {
      const d = new Date(value);
      if (isNaN(d.getTime())) return null;
      const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      return {
        jy,
        jm,
        jd,
        hours: d.getHours(),
        minutes: d.getMinutes(),
      };
    } catch {
      return null;
    }
  }, [value]);

  // Today in Jalali
  const todayJalali = useMemo(() => {
    const now = new Date();
    const [jy, jm, jd] = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    return { jy, jm, jd, hours: now.getHours(), minutes: now.getMinutes() };
  }, []);

  // Current view month & year in picker
  const [viewYear, setViewYear] = useState<number>(parsedValue?.jy || todayJalali.jy);
  const [viewMonth, setViewMonth] = useState<number>(parsedValue?.jm || todayJalali.jm);
  const [selectedTime, setSelectedTime] = useState({
    hours: parsedValue?.hours ?? 9,
    minutes: parsedValue?.minutes ?? 0,
  });

  // Sync view when value changes from outside
  useEffect(() => {
    if (parsedValue) {
      setViewYear(parsedValue.jy);
      setViewMonth(parsedValue.jm);
      setSelectedTime({ hours: parsedValue.hours, minutes: parsedValue.minutes });
    }
  }, [parsedValue]);

  // Close popup on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Generate days grid for current Jalali month
  const daysInMonth = getJalaliMonthDays(viewYear, viewMonth);

  // Day of week of the 1st of this Jalali month (0 = Saturday, 6 = Friday)
  const firstDayOfWeek = useMemo(() => {
    const [gy, gm, gd] = jalaliToGregorian(viewYear, viewMonth, 1);
    const gDate = new Date(gy, gm - 1, gd);
    // In JS: 0 is Sunday, 6 is Saturday.
    // In Persian: 0 is Saturday, 1 is Sunday, ... 6 is Friday
    const jsDay = gDate.getDay();
    return (jsDay + 1) % 7;
  }, [viewYear, viewMonth]);

  const handleDaySelect = (day: number) => {
    const [gy, gm, gd] = jalaliToGregorian(viewYear, viewMonth, day);
    const gYear = String(gy);
    const gMonth = String(gm).padStart(2, '0');
    const gDay = String(gd).padStart(2, '0');

    if (includeTime) {
      const hh = String(selectedTime.hours).padStart(2, '0');
      const mm = String(selectedTime.minutes).padStart(2, '0');
      onChange(`${gYear}-${gMonth}-${gDay}T${hh}:${mm}`);
    } else {
      onChange(`${gYear}-${gMonth}-${gDay}`);
      setIsOpen(false);
    }
  };

  const handleTimeChange = (hours: number, minutes: number) => {
    setSelectedTime({ hours, minutes });
    if (parsedValue) {
      const [gy, gm, gd] = jalaliToGregorian(parsedValue.jy, parsedValue.jm, parsedValue.jd);
      const gYear = String(gy);
      const gMonth = String(gm).padStart(2, '0');
      const gDay = String(gd).padStart(2, '0');
      const hh = String(hours).padStart(2, '0');
      const mm = String(minutes).padStart(2, '0');
      onChange(`${gYear}-${gMonth}-${gDay}T${hh}:${mm}`);
    }
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const handleSetToday = () => {
    setViewYear(todayJalali.jy);
    setViewMonth(todayJalali.jm);
    handleDaySelect(todayJalali.jd);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setIsOpen(false);
  };

  // Formatted display string
  const displayString = useMemo(() => {
    if (!parsedValue) return '';
    const y = toPersianDigits(parsedValue.jy);
    const m = PERSIAN_MONTH_NAMES[parsedValue.jm - 1];
    const d = toPersianDigits(parsedValue.jd);
    if (includeTime) {
      const hh = toPersianDigits(String(parsedValue.hours).padStart(2, '0'));
      const mm = toPersianDigits(String(parsedValue.minutes).padStart(2, '0'));
      return `${d} ${m} ${y} ساعت ${hh}:${mm}`;
    }
    return `${d} ${m} ${y}`;
  }, [parsedValue, includeTime]);

  // Year options for dropdown
  const yearOptions = useMemo(() => {
    const years: number[] = [];
    const currentY = todayJalali.jy;
    for (let y = currentY - 5; y <= currentY + 10; y++) {
      years.push(y);
    }
    return years;
  }, [todayJalali.jy]);

  return (
    <div className={`relative ${className}`} ref={containerRef} dir="rtl">
      {label && (
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Input Trigger Bar */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3 py-2 bg-white dark:bg-slate-800 border rounded-xl cursor-pointer transition text-sm select-none ${
          disabled
            ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
            : isOpen
            ? 'border-brand-500 ring-2 ring-brand-500/20 shadow-sm'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <CalendarIcon className="w-4 h-4 text-brand-600 shrink-0" />
          {displayString ? (
            <span className="font-medium text-slate-800 dark:text-white truncate">
              {displayString}
            </span>
          ) : (
            <span className="text-slate-400 text-xs truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 mr-1">
          {value && !disabled && !required && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-slate-400 hover:text-rose-500 rounded-md transition"
              title="پاک کردن تاریخ"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Floating Persian Calendar Popover */}
      {isOpen && (
        <div className="absolute top-full mt-2 right-0 z-50 w-72 sm:w-80 p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
          {/* Header Controls: Month & Year selection + Prev/Next */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
              title="ماه بعدی"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="text-xs font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                {PERSIAN_MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="text-xs font-bold font-mono text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {toPersianDigits(y)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
              title="ماه قبلی"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Names Header */}
          <div className="grid grid-cols-7 gap-1 mb-2 text-center text-[11px] font-bold text-slate-400 dark:text-slate-500">
            {PERSIAN_DAY_NAMES.map((d, i) => (
              <div key={d} className={i === 6 ? 'text-rose-400' : ''}>
                {d.slice(0, 1)}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Empty offset cells before day 1 */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="h-8" />
            ))}

            {/* Days of Month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const isSelected =
                parsedValue?.jy === viewYear &&
                parsedValue?.jm === viewMonth &&
                parsedValue?.jd === dayNum;
              const isToday =
                todayJalali.jy === viewYear &&
                todayJalali.jm === viewMonth &&
                todayJalali.jd === dayNum;

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => handleDaySelect(dayNum)}
                  className={`h-8 rounded-lg text-xs font-medium transition flex items-center justify-center relative ${
                    isSelected
                      ? 'bg-brand-600 text-white font-bold shadow-sm shadow-brand-500/30'
                      : isToday
                      ? 'border border-brand-500 text-brand-600 dark:text-brand-400 font-bold hover:bg-brand-50 dark:hover:bg-brand-950/30'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {toPersianDigits(dayNum)}
                  {isToday && !isSelected && (
                    <span className="w-1 h-1 rounded-full bg-brand-500 absolute bottom-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Time Selector (if includeTime is true) */}
          {includeTime && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5 text-brand-500" />
                <span>ساعت:</span>
              </div>
              <div className="flex items-center gap-1.5 font-mono">
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={String(selectedTime.hours).padStart(2, '0')}
                  onChange={(e) => {
                    const h = Math.min(23, Math.max(0, parseInt(e.target.value, 10) || 0));
                    handleTimeChange(h, selectedTime.minutes);
                  }}
                  className="w-11 px-1.5 py-1 text-center text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <span className="text-slate-400 font-bold">:</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  step="5"
                  value={String(selectedTime.minutes).padStart(2, '0')}
                  onChange={(e) => {
                    const m = Math.min(59, Math.max(0, parseInt(e.target.value, 10) || 0));
                    handleTimeChange(selectedTime.hours, m);
                  }}
                  className="w-11 px-1.5 py-1 text-center text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleSetToday}
              className="text-brand-600 hover:text-brand-700 font-bold transition"
            >
              انتخاب امروز
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-700 font-medium transition"
            >
              تأیید و بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
