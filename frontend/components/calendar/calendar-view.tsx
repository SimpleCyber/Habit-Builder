"use client";

import type { TaskHistoryEntry } from "@/lib/firebase-db";
import {
  getTodayString,
  normalizeToLocalDateString,
} from "@/lib/date-utils";

interface CalendarViewProps {
  history: TaskHistoryEntry[];
}

export function CalendarView({ history }: CalendarViewProps) {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const firstDay = new Date(currentYear, currentMonth, 1);
  const lastDay = new Date(currentYear, currentMonth + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  const days = ["S", "M", "T", "W", "T", "F", "S"];
  const todayStr = getTodayString(today);
  const completedDates = new Set(
    history.map((h) => normalizeToLocalDateString(h.date)).filter(Boolean),
  );

  const hasEntry = (day: number) => {
    const dayStr = getTodayString(new Date(currentYear, currentMonth, day));
    return completedDates.has(dayStr);
  };

  const isToday = (day: number) => {
    const dayStr = getTodayString(new Date(currentYear, currentMonth, day));
    return dayStr === todayStr;
  };

  return (
    <div className="grid grid-cols-7 gap-1.5">
      {/* Day headers */}
      {days.map((day, i) => (
        <div
          key={`${day}-${i}`}
          className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400 pb-1"
        >
          {day}
        </div>
      ))}

      {/* Empty cells for days before month starts */}
      {Array.from({ length: startingDayOfWeek }).map((_, i) => (
        <div key={`empty-${i}`} className="h-8 sm:h-9" />
      ))}

      {/* Days of the month */}
      {Array.from({ length: daysInMonth }).map((_, i) => {
        const day = i + 1;
        const hasEntryForDay = hasEntry(day);
        const isTodayDay = isToday(day);
        const bgColor = hasEntryForDay
          ? "bg-green-500 dark:bg-green-600 text-white shadow-sm"
          : "bg-gray-200/80 dark:bg-gray-700/80 text-gray-600 dark:text-gray-300";
        const todayRing = isTodayDay ? "ring-2 ring-purple-500 ring-offset-1 ring-offset-background" : "";

        return (
          <div
            key={day}
            className={`calendar-day h-8 sm:h-9 w-full ${bgColor} ${todayRing} rounded-lg text-center text-xs flex items-center justify-center font-semibold relative transition-colors`}
          >
            {day}
            {hasEntryForDay && (
              <span className="absolute bottom-1 w-1 h-1 rounded-full bg-white/90" />
            )}
          </div>
        );
      })}
    </div>
  );
}
