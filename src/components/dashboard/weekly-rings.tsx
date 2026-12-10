"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { Meal } from "@/types";

interface WeeklyRingsProps {
  meals: Meal[];
  goalCalories: number;
  selectedDateISO: string;
  onSelectDate: (dateISO: string) => void;
}

interface DayData {
  dayName: string;
  dayNum: number;
  dateISO: string;
  isToday: boolean;
  isSelected: boolean;
  calories: number;
  pct: number;
  isGoalMet: boolean;
}

function getLocalDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseMealLocalDateString(timestamp: string): string {
  if (!timestamp) return "unknown";
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) {
    if (/^\d{4}-\d{2}-\d{2}/.test(timestamp)) {
      return timestamp.split("T")[0].split(" ")[0];
    }
    return "unknown";
  }
  return getLocalDateString(d);
}

export function WeeklyRings({
  meals,
  goalCalories,
  selectedDateISO,
  onSelectDate,
}: WeeklyRingsProps) {
  const weekDays: DayData[] = useMemo(() => {
    const today = new Date();
    const todayISO = getLocalDateString(today);

    // Find Monday of the current week
    const currentDayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon...
    const distanceToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
    
    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);

    const days: DayData[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateISO = getLocalDateString(d);
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      const dayNum = d.getDate();

      // Calculate total calories for this day
      const dayMeals = meals.filter(
        (m) => m.timestamp && parseMealLocalDateString(m.timestamp) === dateISO
      );
      const calories = dayMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
      const pct = Math.min(calories / (goalCalories || 1), 1);
      const isGoalMet = calories >= goalCalories * 0.85 && goalCalories > 0;

      days.push({
        dayName,
        dayNum,
        dateISO,
        isToday: dateISO === todayISO,
        isSelected: dateISO === selectedDateISO,
        calories,
        pct,
        isGoalMet,
      });
    }

    return days;
  }, [meals, goalCalories, selectedDateISO]);

  return (
    <div className="w-full bg-surface border border-border/50 rounded-3xl p-4 shadow-card">
      <div className="flex items-center justify-between mb-3 px-1">
        <p className="text-[13px] font-bold text-text-primary">Weekly Activity</p>
        <span className="text-[11px] font-semibold text-text-tertiary">Tap any day to view</span>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
        {weekDays.map((day) => {
          const size = 36;
          const stroke = 3.5;
          const r = (size - stroke) / 2;
          const circ = 2 * Math.PI * r;

          return (
            <button
              key={day.dateISO}
              onClick={() => onSelectDate(day.dateISO)}
              className={`flex flex-col items-center py-2 px-1 rounded-2xl transition-all relative ${
                day.isSelected
                  ? "bg-surface-2 border border-orange/40 shadow-sm"
                  : "hover:bg-surface-2/50"
              }`}
            >
              {/* Day name */}
              <span className={`text-[10px] font-bold mb-1.5 ${
                day.isSelected ? "text-orange" : "text-text-tertiary"
              }`}>
                {day.dayName}
              </span>

              {/* Mini ring container */}
              <div className="relative flex items-center justify-center mb-1" style={{ width: size, height: size }}>
                <svg width={size} height={size} className="-rotate-90">
                  <circle
                    cx={size / 2} cy={size / 2} r={r}
                    fill="none" stroke="var(--border)" strokeWidth={stroke}
                  />
                  <motion.circle
                    cx={size / 2} cy={size / 2} r={r}
                    fill="none"
                    stroke="var(--accent-orange)"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    initial={{ strokeDashoffset: circ }}
                    animate={{ strokeDashoffset: circ * (1 - day.pct) }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </svg>

                {/* Day number / check badge inside ring */}
                <div className="absolute inset-0 flex items-center justify-center">
                  {day.isGoalMet ? (
                    <span className="h-4 w-4 rounded-full bg-emerald-500 flex items-center justify-center shadow-xs">
                      <Check size={10} className="text-white" strokeWidth={3} />
                    </span>
                  ) : (
                    <span className={`tabular text-[11px] font-black ${
                      day.isSelected ? "text-text-primary" : "text-text-secondary"
                    }`}>
                      {day.dayNum}
                    </span>
                  )}
                </div>
              </div>

              {/* Today indicator dot */}
              {day.isToday && (
                <span className="h-1 w-1 rounded-full bg-orange mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
