'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface DatePickerProps {
  value: string; // ISO string: "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm"
  onChange: (value: string) => void;
  showTime?: boolean;
  placeholder?: string;
  className?: string;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

function parseValue(val: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  if (!val) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      hour: now.getHours(),
      minute: now.getMinutes(),
    };
  }
  const parts = val.split('T');
  const datePart = parts[0];
  const timePart = parts[1] || '00:00';
  const [y, m, d] = datePart.split('-').map(Number);
  const [h, min] = timePart.split(':').map(Number);
  return {
    year: y,
    month: m - 1,
    day: d,
    hour: h || 0,
    minute: min || 0,
  };
}

function formatDisplay(val: string, showTime: boolean): string {
  if (!val) return '';
  const parts = val.split('T');
  const dateStr = parts[0].replace(/-/g, '/');
  if (showTime && parts[1]) {
    return `${dateStr} ${parts[1]}`;
  }
  return dateStr;
}

export default function DatePicker({
  value,
  onChange,
  showTime = false,
  placeholder = '选择日期',
  className = '',
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const parsed = parseValue(value);
  const [viewYear, setViewYear] = useState(parsed.year);
  const [viewMonth, setViewMonth] = useState(parsed.month);
  const [selHour, setSelHour] = useState(parsed.hour);
  const [selMinute, setSelMinute] = useState(parsed.minute);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      const p = parseValue(value);
      setViewYear(p.year);
      setViewMonth(p.month);
      setSelHour(p.hour);
      setSelMinute(p.minute);
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: Event) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('touchstart', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('touchstart', handler);
    };
  }, [open]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const today = new Date();
  const selected = parseValue(value);

  function selectDay(day: number) {
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (showTime) {
      onChange(
        `${dateStr}T${String(selHour).padStart(2, '0')}:${String(selMinute).padStart(2, '0')}`
      );
    } else {
      onChange(dateStr);
    }
    if (!showTime) setOpen(false);
  }

  function confirmTime() {
    const dateStr = value
      ? value.split('T')[0]
      : `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(selected.day || today.getDate()).padStart(2, '0')}`;
    onChange(
      `${dateStr}T${String(selHour).padStart(2, '0')}:${String(selMinute).padStart(2, '0')}`
    );
    setOpen(false);
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const displayText = value ? formatDisplay(value, showTime) : '';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full px-3.5 py-2.5 rounded-xl text-left text-sm transition-all duration-150 cursor-pointer ${className}`}
        style={{
          backgroundColor: 'var(--home-input-bg)',
          border: '1px solid var(--home-border-subtle)',
          color: displayText
            ? 'var(--home-text-primary)'
            : 'var(--home-text-secondary)',
        }}
      >
        {displayText || placeholder}
      </button>

      {open && (
        <div
          ref={panelRef}
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center backdrop-blur-sm"
          style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="rounded-t-2xl sm:rounded-2xl w-full sm:max-w-xs mx-0 sm:mx-4 backdrop-blur-2xl overflow-hidden"
            style={{
              background: 'var(--home-modal-bg)',
              border: '1px solid var(--home-glass-border)',
              boxShadow: 'var(--home-card-shadow-hover)',
              color: 'var(--home-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="px-4 py-3.5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--home-divider)' }}
            >
              <button
                type="button"
                onClick={prevMonth}
                aria-label="上个月"
                className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-chip-muted-bg)',
                  color: 'var(--home-text-primary)',
                }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span
                className="font-semibold text-sm"
                style={{ color: 'var(--home-text-primary)' }}
              >
                {viewYear}年{viewMonth + 1}月
              </span>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="下个月"
                className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-chip-muted-bg)',
                  color: 'var(--home-text-primary)',
                }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday headers */}
            <div className="px-4 pt-3 grid grid-cols-7 gap-1">
              {WEEKDAYS.map((d) => (
                <div
                  key={d}
                  className="text-center text-xs font-medium py-1"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Day grid */}
            <div className="px-4 pb-3 grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isToday =
                  day === today.getDate() &&
                  viewMonth === today.getMonth() &&
                  viewYear === today.getFullYear();
                const isSelected =
                  Boolean(value) &&
                  day === selected.day &&
                  viewMonth === selected.month &&
                  viewYear === selected.year;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => selectDay(day)}
                    className="h-9 rounded-lg text-sm font-medium transition-all cursor-pointer"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--home-btn-primary-bg)',
                            color: 'var(--home-btn-primary-fg)',
                          }
                        : isToday
                          ? {
                              backgroundColor: 'var(--home-tag-bg)',
                              color: 'var(--home-accent-ink)',
                              border: '1px solid var(--home-tag-border)',
                            }
                          : {
                              color: 'var(--home-text-primary)',
                            }
                    }
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Time picker */}
            {showTime && (
              <div className="px-4 pb-3 flex items-center justify-center gap-2">
                <select
                  value={selHour}
                  onChange={(e) => setSelHour(Number(e.target.value))}
                  className="rounded-lg px-2.5 py-1.5 text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  {Array.from({ length: 24 }).map((_, i) => (
                    <option key={i} value={i}>
                      {String(i).padStart(2, '0')}时
                    </option>
                  ))}
                </select>
                <span style={{ color: 'var(--home-text-secondary)' }}>:</span>
                <select
                  value={selMinute}
                  onChange={(e) => setSelMinute(Number(e.target.value))}
                  className="rounded-lg px-2.5 py-1.5 text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  {Array.from({ length: 60 }).map((_, i) => (
                    <option key={i} value={i}>
                      {String(i).padStart(2, '0')}分
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Actions */}
            <div
              className="p-4 border-t flex gap-2"
              style={{ borderColor: 'var(--home-divider)' }}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-chip-muted-bg)',
                  color: 'var(--home-text-primary)',
                }}
              >
                取消
              </button>
              <button
                type="button"
                onClick={showTime ? confirmTime : () => setOpen(false)}
                className="flex-1 py-2 rounded-xl text-sm font-semibold transition-opacity cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-btn-primary-bg)',
                  color: 'var(--home-btn-primary-fg)',
                }}
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
