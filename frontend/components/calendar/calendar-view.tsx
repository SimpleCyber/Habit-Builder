"use client";

import { useMemo, useState } from "react";
import type { TaskHistoryEntry } from "@/lib/types";
import {
  getTodayString,
  getYesterdayString,
  normalizeToLocalDateString,
} from "@/lib/date-utils";
import { PhotoCollage, getEntryPhotos } from "@/components/ui/photo-collage";

interface CalendarViewProps {
  history: TaskHistoryEntry[];
}

function NoPostIllustration() {
  return (
    <svg
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-24 h-20 mx-auto text-muted-foreground/70"
      aria-hidden="true"
    >
      <rect
        x="18"
        y="16"
        width="84"
        height="66"
        rx="12"
        className="fill-muted/50 stroke-border"
        strokeWidth="2"
      />
      <path
        d="M18 32H102"
        className="stroke-border"
        strokeWidth="2"
      />
      <rect
        x="34"
        y="10"
        width="6"
        height="12"
        rx="3"
        className="fill-muted-foreground/40"
      />
      <rect
        x="80"
        y="10"
        width="6"
        height="12"
        rx="3"
        className="fill-muted-foreground/40"
      />
      <circle
        cx="60"
        cy="56"
        r="14"
        className="fill-background stroke-muted-foreground/40"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <path
        d="M55 51L65 61M65 51L55 61"
        className="stroke-muted-foreground/60"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CalendarView({ history }: CalendarViewProps) {
  const today = new Date();
  const todayStr = getTodayString(today);
  const yesterdayStr = getYesterdayString(today);

  const [viewDate, setViewDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();
  const isCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const firstDay = new Date(viewYear, viewMonth, 1);
  const lastDay = new Date(viewYear, viewMonth + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  const days = ["S", "M", "T", "W", "T", "F", "S"];

  const entriesByDate = useMemo(() => {
    const map = new Map<string, TaskHistoryEntry[]>();
    for (const entry of history) {
      const key = normalizeToLocalDateString(entry.date);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(entry);
      map.set(key, list);
    }
    return map;
  }, [history]);

  const selectedEntries = entriesByDate.get(selectedDateStr) || [];

  const selectedLabel = useMemo(() => {
    if (selectedDateStr === todayStr) return "Today";
    if (selectedDateStr === yesterdayStr) return "Yesterday";
    const parsed = new Date(`${selectedDateStr}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return selectedDateStr;
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [selectedDateStr, todayStr, yesterdayStr]);

  const goToPrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    if (isCurrentMonth) return;
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const monthTitle = viewDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-4">
      {/* Month Navigation Header */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={goToPrevMonth}
          className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title="Previous month"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <span className="text-sm font-bold tracking-tight">{monthTitle}</span>

        <button
          type="button"
          onClick={goToNextMonth}
          disabled={isCurrentMonth}
          className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors disabled:opacity-30 disabled:pointer-events-none"
          title="Next month"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day, i) => (
          <div
            key={`${day}-${i}`}
            className="text-center text-xs font-semibold text-gray-500 dark:text-gray-400 pb-1"
          >
            {day}
          </div>
        ))}

        {Array.from({ length: startingDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} className="h-8 sm:h-9" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dayStr = getTodayString(new Date(viewYear, viewMonth, day));
          const hasEntryForDay = entriesByDate.has(dayStr);
          const isTodayDay = dayStr === todayStr;
          const isSelected = dayStr === selectedDateStr;

          const bgColor = hasEntryForDay
            ? "bg-green-500 dark:bg-green-600 text-white shadow-sm"
            : "bg-gray-200/80 dark:bg-gray-700/80 text-gray-600 dark:text-gray-300 hover:bg-gray-300/80 dark:hover:bg-gray-600/80";

          const ringClass = isSelected
            ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
            : isTodayDay
              ? "ring-2 ring-purple-500 ring-offset-1 ring-offset-background"
              : "";

          return (
            <button
              type="button"
              key={dayStr}
              onClick={() => setSelectedDateStr(dayStr)}
              className={`calendar-day h-8 sm:h-9 w-full ${bgColor} ${ringClass} rounded-lg text-center text-xs flex items-center justify-center font-semibold relative transition-all cursor-pointer`}
            >
              {day}
              {hasEntryForDay && (
                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-white/90" />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Post Preview */}
      <div className="pt-3 border-t border-border/70">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {selectedLabel}
          </span>
          {selectedEntries.length > 0 && (
            <span className="text-xs text-green-600 dark:text-green-400 font-semibold">
              Completed
            </span>
          )}
        </div>

        {selectedEntries.length > 0 ? (
          <div className="space-y-3">
            {selectedEntries.map((entry, idx) => {
              const photos = getEntryPhotos(entry);
              const timeStr = new Date(entry.date).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });
              return (
                <div
                  key={entry.id || idx}
                  className="rounded-xl border border-border bg-background/60 p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-foreground whitespace-pre-wrap flex-1">
                      {entry.text}
                    </p>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {timeStr}
                    </span>
                  </div>
                  {photos.length > 0 && (
                    <PhotoCollage photos={photos} compact />
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 py-5 px-4 text-center space-y-1.5">
            <NoPostIllustration />
            <p className="text-sm font-semibold text-foreground">
              No post available
            </p>
            <p className="text-xs text-muted-foreground">
              No check-in was recorded on {selectedLabel.toLowerCase()}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
