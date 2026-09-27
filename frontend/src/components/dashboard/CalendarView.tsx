'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../lib/api';
import {
  Calendar as CalendarIcon,
  ChevronRight,
  ChevronLeft,
  Filter,
  Layers,
  FileCheck,
  CheckSquare,
  Clock,
  MapPin,
  User,
  BookOpen,
  Info,
  X,
  Sparkles,
  List,
  Grid,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  formatDate,
  formatDateTime,
  PERSIAN_MONTH_NAMES,
  gregorianToJalali,
  jalaliToGregorian,
  getJalaliMonthDays,
  toPersianDigits,
} from '../../lib/utils';

interface CalendarEvent {
  id: string;
  title: string;
  type: 'CLASS_SESSION' | 'EXAM' | 'TASK';
  date?: string;
  start?: string;
  end?: string;
  startAt?: string;
  endAt?: string;
  startTime?: string;
  endTime?: string;
  status?: string;
  room?: string;
  className?: string;
  courseName?: string;
  teacherName?: string;
  metadata?: any;
}

const PERSIAN_WEEKDAYS = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
];

// Helper to format Date into "YYYY-MM-DD" in local time (immune to UTC off-by-one shifts)
function formatLocalDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function CalendarView() {
  const [currentJalali, setCurrentJalali] = useState(() => {
    const now = new Date();
    const [jy, jm] = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    return { year: jy, month: jm };
  });
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Calculate start & end of current Persian month query window
  const { startDateStr, endDateStr, monthLabel } = useMemo(() => {
    const daysInMonth = getJalaliMonthDays(currentJalali.year, currentJalali.month);
    const [startGy, startGm, startGd] = jalaliToGregorian(currentJalali.year, currentJalali.month, 1);
    const [endGy, endGm, endGd] = jalaliToGregorian(currentJalali.year, currentJalali.month, daysInMonth);

    const queryStart = new Date(startGy, startGm - 1, startGd);
    queryStart.setDate(queryStart.getDate() - 10);

    const queryEnd = new Date(endGy, endGm - 1, endGd);
    queryEnd.setDate(queryEnd.getDate() + 10);

    const label = `${PERSIAN_MONTH_NAMES[currentJalali.month - 1]} ${toPersianDigits(currentJalali.year)}`;

    return {
      startDateStr: formatLocalDate(queryStart),
      endDateStr: formatLocalDate(queryEnd),
      monthLabel: label,
    };
  }, [currentJalali]);

  // Fetch calendar events
  const fetchEvents = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        startDate: startDateStr,
        endDate: endDateStr,
      });
      if (selectedType !== 'ALL') {
        params.append('type', selectedType);
      }

      const res: any = await api.get(`/calendar?${params.toString()}`);
      const rawList = Array.isArray(res) ? res : res?.items || res?.events || [];

      // Defensively normalize every event
      const normalized: CalendarEvent[] = rawList.map((ev: any) => {
        const start = ev.start || ev.startAt || '';
        const end = ev.end || ev.endAt || start;
        let dateStr = ev.date || '';
        if (!dateStr && start) {
          dateStr = start.includes('T') ? start.split('T')[0] : start;
        }

        return {
          id: String(ev.id || Math.random()),
          title: ev.title || 'رویداد آموزشی',
          type: ev.type || 'CLASS_SESSION',
          date: dateStr,
          start,
          end,
          startAt: start,
          endAt: end,
          startTime: ev.startTime || (start.includes('T') ? start.split('T')[1]?.substring(0, 5) : ''),
          endTime: ev.endTime || (end.includes('T') ? end.split('T')[1]?.substring(0, 5) : ''),
          status: ev.status || ev.metadata?.status || '',
          room: ev.room || ev.metadata?.room || '',
          className: ev.className || ev.class?.name || ev.metadata?.className || '',
          courseName: ev.courseName || ev.course?.name || ev.metadata?.courseName || '',
          teacherName: ev.teacherName || ev.metadata?.teacher || '',
          metadata: ev.metadata || {},
        };
      });

      setEvents(normalized);
    } catch (err: any) {
      console.error('Failed to load calendar events:', err);
      setLoadError(err.message || 'خطا در بارگذاری رویدادهای تقویم');
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [startDateStr, endDateStr, selectedType]);

  // Month navigation
  const handlePrevMonth = () => {
    setCurrentJalali((prev) =>
      prev.month === 1 ? { year: prev.year - 1, month: 12 } : { ...prev, month: prev.month - 1 }
    );
  };

  const handleNextMonth = () => {
    setCurrentJalali((prev) =>
      prev.month === 12 ? { year: prev.year + 1, month: 1 } : { ...prev, month: prev.month + 1 }
    );
  };

  const handleToday = () => {
    const now = new Date();
    const [jy, jm] = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    setCurrentJalali({ year: jy, month: jm });
  };

  // Build authentic Persian calendar grid cells for current month
  const calendarCells = useMemo(() => {
    const { year, month } = currentJalali;
    const daysInMonth = getJalaliMonthDays(year, month);

    // First day of current Jalali month in Gregorian
    const [firstGy, firstGm, firstGd] = jalaliToGregorian(year, month, 1);
    const firstGDate = new Date(firstGy, firstGm - 1, firstGd);
    // Saturday = 0, Friday = 6
    const firstDayIndex = (firstGDate.getDay() + 1) % 7;

    const cells: { date: Date; isCurrentMonth: boolean; dateStr: string; persianDayNumber: string }[] = [];

    // Previous month filler days
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const prevMonthDays = getJalaliMonthDays(prevYear, prevMonth);

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const pDay = prevMonthDays - i;
      const [pGy, pGm, pGd] = jalaliToGregorian(prevYear, prevMonth, pDay);
      const d = new Date(pGy, pGm - 1, pGd);
      cells.push({
        date: d,
        isCurrentMonth: false,
        dateStr: formatLocalDate(d),
        persianDayNumber: toPersianDigits(pDay),
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const [gy, gm, gd] = jalaliToGregorian(year, month, day);
      const d = new Date(gy, gm - 1, gd);
      cells.push({
        date: d,
        isCurrentMonth: true,
        dateStr: formatLocalDate(d),
        persianDayNumber: toPersianDigits(day),
      });
    }

    // Next month filler days to complete grid rows
    const remaining = (7 - (cells.length % 7)) % 7;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;

    for (let day = 1; day <= remaining; day++) {
      const [nGy, nGm, nGd] = jalaliToGregorian(nextYear, nextMonth, day);
      const d = new Date(nGy, nGm - 1, nGd);
      cells.push({
        date: d,
        isCurrentMonth: false,
        dateStr: formatLocalDate(d),
        persianDayNumber: toPersianDigits(day),
      });
    }

    return cells;
  }, [currentJalali]);

  // Group events by date string "YYYY-MM-DD"
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    if (!Array.isArray(events)) return map;

    events.forEach((ev) => {
      let dateKey = ev.date || '';
      if (!dateKey && ev.start) {
        dateKey = ev.start.includes('T') ? ev.start.split('T')[0] : ev.start;
      }
      if (dateKey) {
        const existing = map.get(dateKey) || [];
        existing.push(ev);
        map.set(dateKey, existing);
      }
    });
    return map;
  }, [events]);

  // Time display formatter
  const formatTimeDisplay = (ev: CalendarEvent) => {
    if (ev.startTime && ev.endTime) {
      return `${ev.startTime} تا ${ev.endTime}`;
    }
    if (ev.startTime) return ev.startTime;

    const start = ev.start || ev.startAt;
    const end = ev.end || ev.endAt;

    const extractHHmm = (s?: string) => {
      if (!s) return '';
      if (/^\d{2}:\d{2}$/.test(s)) return s;
      if (s.includes('T')) {
        const timePart = s.split('T')[1];
        return timePart ? timePart.substring(0, 5) : '';
      }
      return '';
    };

    const st = extractHHmm(start);
    const et = extractHHmm(end);

    if (st && et && st !== et) return `${st} تا ${et}`;
    if (st) return st;
    return '';
  };

  const getEventBadgeClass = (type: string) => {
    switch (type) {
      case 'CLASS_SESSION':
        return 'bg-brand-50 text-brand-800 border border-brand-200 hover:bg-brand-100';
      case 'EXAM':
        return 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100';
      case 'TASK':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100';
      default:
        return 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100';
    }
  };

  const getEventTypeLabel = (type: string) => {
    switch (type) {
      case 'CLASS_SESSION':
        return 'جلسه کلاسی';
      case 'EXAM':
        return 'آزمون آموزشی';
      case 'TASK':
        return 'تسک / تکلیف';
      default:
        return type;
    }
  };

  const getEventTypeIcon = (type: string) => {
    switch (type) {
      case 'CLASS_SESSION':
        return <Layers className="w-3.5 h-3.5 text-brand-600 shrink-0" />;
      case 'EXAM':
        return <FileCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />;
      case 'TASK':
        return <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
      default:
        return <CalendarIcon className="w-3.5 h-3.5 text-slate-600 shrink-0" />;
    }
  };

  const todayStr = formatLocalDate(new Date());

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shadow-xs">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span>تقویم جامع آموزشی و رویدادها</span>
                <span className="text-xs bg-brand-50 text-brand-800 px-2.5 py-0.5 rounded-full font-medium border border-brand-200">
                  فاز ۱۰
                </span>
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                مشاهده جلسات کلاسی، آزمون‌ها، مهلت تکالیف و تسک‌ها در یک بستر متمرکز و تقویمی
              </p>
            </div>
          </div>

          {/* Month Navigation */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToday}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
            >
              امروز
            </button>
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 shadow-2xs">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition"
                title="ماه قبل"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="px-4 text-xs font-black text-slate-800 min-w-[130px] text-center">
                {monthLabel}
              </span>
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition"
                title="ماه بعد"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={fetchEvents}
              disabled={isLoading}
              className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition"
              title="تازه‌سازی"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-brand-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filters & View Modes */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          {/* Type Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" />
              فیلتر نوع:
            </span>
            <button
              onClick={() => setSelectedType('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                selectedType === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              همه رویدادها
            </button>
            <button
              onClick={() => setSelectedType('CLASS_SESSION')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                selectedType === 'CLASS_SESSION'
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'bg-brand-50 text-brand-800 hover:bg-brand-100 border border-brand-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-brand-500"></span>
              جلسات کلاسی
            </button>
            <button
              onClick={() => setSelectedType('EXAM')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                selectedType === 'EXAM'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              آزمون‌ها
            </button>
            <button
              onClick={() => setSelectedType('TASK')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                selectedType === 'TASK'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              تسک‌ها و تکالیف
            </button>
          </div>

          {/* Grid vs List View */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                viewMode === 'grid' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>ماهانه</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
                viewMode === 'list' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <List className="w-4 h-4" />
              <span>لیست زمانی</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {loadError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2.5 text-xs text-rose-800 font-bold">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Main View Area */}
      {viewMode === 'grid' ? (
        /* Calendar Month Grid */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              {/* Weekday Header */}
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center text-xs font-black text-slate-600">
            {PERSIAN_WEEKDAYS.map((dayName, idx) => (
              <div
                key={dayName}
                className={`py-3.5 border-l border-slate-200 last:border-l-0 ${
                  idx === 6 ? 'text-rose-600' : ''
                }`}
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 text-xs">
            {calendarCells.map((cell, index) => {
              const dayEvents = eventsByDate.get(cell.dateStr) || [];
              const isToday = cell.dateStr === todayStr;

              return (
                <div
                  key={`${cell.dateStr}-${index}`}
                  className={`min-h-[115px] p-2 flex flex-col justify-between transition border-l border-b border-slate-100 ${
                    cell.isCurrentMonth ? 'bg-white' : 'bg-slate-50/50 text-slate-400'
                  } ${isToday ? 'bg-brand-50/40' : ''}`}
                >
                  {/* Day number header */}
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        isToday
                          ? 'bg-brand-600 text-white shadow-xs'
                          : cell.isCurrentMonth
                          ? 'text-slate-800'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.persianDayNumber}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] text-slate-400 font-mono">
                        {dayEvents.length} رویداد
                      </span>
                    )}
                  </div>

                  {/* Events list inside cell */}
                  <div className="space-y-1 overflow-y-auto max-h-[85px] no-scrollbar">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <button
                        key={ev.id}
                        onClick={() => setSelectedEvent(ev)}
                        className={`w-full text-right px-2 py-1 rounded-lg text-[11px] font-bold truncate flex items-center gap-1.5 transition ${getEventBadgeClass(
                          ev.type
                        )}`}
                        title={ev.title}
                      >
                        {getEventTypeIcon(ev.type)}
                        <span className="truncate">{ev.title}</span>
                      </button>
                    ))}
                    {dayEvents.length > 3 && (
                      <button
                        onClick={() => setSelectedEvent(dayEvents[3])}
                        className="w-full text-center text-[10px] text-slate-500 font-bold hover:underline"
                      >
                        +{dayEvents.length - 3} مورد دیگر
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
            </div>
          </div>
        </div>
      ) : (
        /* List / Agenda View */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-600" />
            <span>رویدادهای زمانی ماه جاری ({events.length} رویداد)</span>
          </h2>

          {events.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <CalendarIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p className="text-xs">هیچ رویدادی در این بازه زمانی یافت نشد.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => setSelectedEvent(ev)}
                  className="p-4 rounded-2xl border border-slate-200/80 hover:border-brand-300 hover:shadow-xs transition cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      {getEventTypeIcon(ev.type)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-bold text-slate-900">{ev.title}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getEventBadgeClass(ev.type)}`}>
                          {getEventTypeLabel(ev.type)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1.5">
                        <span className="flex items-center gap-1">
                          <CalendarIcon className="w-3.5 h-3.5" />
                          {formatDate(ev.date || ev.start)}
                        </span>
                        {formatTimeDisplay(ev) && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {formatTimeDisplay(ev)}
                          </span>
                        )}
                        {ev.room && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            اتاق: {ev.room}
                          </span>
                        )}
                        {ev.teacherName && (
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            دبیر: {ev.teacherName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition self-end md:self-center">
                    مشاهده جزئیات
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full border border-slate-200 shadow-xl space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-slate-100">
                  {getEventTypeIcon(selectedEvent.type)}
                </div>
                <div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getEventBadgeClass(selectedEvent.type)}`}>
                    {getEventTypeLabel(selectedEvent.type)}
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-1">
                    {selectedEvent.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <CalendarIcon className="w-4 h-4 text-slate-400" />
                  تاریخ رویداد:
                </span>
                <span className="font-bold text-slate-800">
                  {formatDate(selectedEvent.date || selectedEvent.start)}
                </span>
              </div>

              {formatTimeDisplay(selectedEvent) && (
                <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-400" />
                    زمان برگزاری:
                  </span>
                  <span className="font-bold text-slate-800 font-mono">
                    {formatTimeDisplay(selectedEvent)}
                  </span>
                </div>
              )}

              {selectedEvent.className && (
                <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-slate-400" />
                    کلاس مربوطه:
                  </span>
                  <span className="font-bold text-slate-800">
                    {selectedEvent.className}
                  </span>
                </div>
              )}

              {selectedEvent.courseName && (
                <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                    نام درس:
                  </span>
                  <span className="font-bold text-slate-800">
                    {selectedEvent.courseName}
                  </span>
                </div>
              )}

              {selectedEvent.teacherName && (
                <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-slate-400" />
                    دبیر / مسئول:
                  </span>
                  <span className="font-bold text-slate-800">
                    {selectedEvent.teacherName}
                  </span>
                </div>
              )}

              {selectedEvent.room && (
                <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    محل / کلاس:
                  </span>
                  <span className="font-bold text-slate-800">
                    {selectedEvent.room}
                  </span>
                </div>
              )}

              {selectedEvent.status && (
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-slate-400" />
                    وضعیت:
                  </span>
                  <span className="font-bold text-slate-800">
                    {selectedEvent.status}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
