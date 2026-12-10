"use client";

import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from "recharts";
import { TrendingUp, PieChart as PieChartIcon, Flame, Beef, Wheat, Droplet } from "lucide-react";
import type { Meal, DailyGoals } from "@/types";

interface NutritionChartsProps {
  meals: Meal[];
  goals: DailyGoals;
  selectedDateISO: string;
  onSelectDate: (dateISO: string) => void;
}

interface DayCalorieData {
  dateISO: string;
  dayName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  isToday: boolean;
  isSelected: boolean;
}

function getLocalDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseMealLocalDate(timestamp: string): string {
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

export function NutritionCharts({
  meals,
  goals,
  selectedDateISO,
  onSelectDate,
}: NutritionChartsProps) {
  const [activeTab, setActiveTab] = useState<"calories" | "macros">("calories");

  // Calculate 7-day data for the current week (Monday to Sunday)
  const weekData: DayCalorieData[] = useMemo(() => {
    const today = new Date();
    const todayISO = getLocalDateString(today);

    const currentDay = today.getDay(); // 0 = Sun, 1 = Mon...
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;

    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);

    const days: DayCalorieData[] = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateISO = getLocalDateString(d);
      const dayName = d.toLocaleDateString("en-US", { weekday: "narrow" }); // M, T, W, T, F, S, S

      const dayMeals = meals.filter(
        (m) => m.timestamp && parseMealLocalDate(m.timestamp) === dateISO
      );

      const dayCalories = dayMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
      const dayProtein = dayMeals.reduce((acc, m) => acc + (m.protein || 0), 0);
      const dayCarbs = dayMeals.reduce((acc, m) => acc + (m.carbs || 0), 0);
      const dayFat = dayMeals.reduce((acc, m) => acc + (m.fat || 0), 0);

      days.push({
        dateISO,
        dayName,
        calories: dayCalories,
        protein: dayProtein,
        carbs: dayCarbs,
        fat: dayFat,
        isToday: dateISO === todayISO,
        isSelected: dateISO === selectedDateISO,
      });
    }

    return days;
  }, [meals, selectedDateISO]);

  // Aggregate weekly macros
  const weeklyTotals = useMemo(() => {
    return weekData.reduce(
      (acc, d) => ({
        calories: acc.calories + d.calories,
        protein: acc.protein + d.protein,
        carbs: acc.carbs + d.carbs,
        fat: acc.fat + d.fat,
        loggedDays: acc.loggedDays + (d.calories > 0 ? 1 : 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, loggedDays: 0 }
    );
  }, [weekData]);

  // Macro calorie energy contribution (4 kcal/g protein, 4 kcal/g carbs, 9 kcal/g fat)
  const macroCalories = useMemo(() => {
    const pKcal = weeklyTotals.protein * 4;
    const cKcal = weeklyTotals.carbs * 4;
    const fKcal = weeklyTotals.fat * 9;
    const totalKcal = pKcal + cKcal + fKcal || 1;

    return {
      proteinPct: Math.round((pKcal / totalKcal) * 100),
      carbsPct: Math.round((cKcal / totalKcal) * 100),
      fatPct: Math.round((fKcal / totalKcal) * 100),
    };
  }, [weeklyTotals]);

  const avgCalories = weeklyTotals.loggedDays > 0
    ? Math.round(weeklyTotals.calories / weeklyTotals.loggedDays)
    : 0;

  return (
    <div className="rounded-2xl bg-surface border border-border/50 shadow-card p-4 space-y-4">
      {/* Header with Switcher */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[14px] font-bold text-text-primary flex items-center gap-1.5 leading-none">
            {activeTab === "calories" ? (
              <>
                <TrendingUp size={15} className="text-orange" />
                Weekly Calories
              </>
            ) : (
              <>
                <PieChartIcon size={15} className="text-protein" />
                Macro Distribution
              </>
            )}
          </p>
          <p className="text-[11px] text-text-tertiary mt-1">
            {activeTab === "calories"
              ? `Avg ${avgCalories} kcal/day · Target ${goals.calories} kcal`
              : `${weeklyTotals.loggedDays} active tracking day(s) this week`}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-surface-2 p-0.5 rounded-xl border border-border/40">
          <button
            onClick={() => setActiveTab("calories")}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
              activeTab === "calories"
                ? "bg-surface text-text-primary shadow-xs"
                : "text-text-tertiary hover:text-text-secondary"
            }`}
          >
            Calories
          </button>
          <button
            onClick={() => setActiveTab("macros")}
            className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
              activeTab === "macros"
                ? "bg-surface text-text-primary shadow-xs"
                : "text-text-tertiary hover:text-text-secondary"
            }`}
          >
            Macros
          </button>
        </div>
      </div>

      {activeTab === "calories" ? (
        /* Calorie Bar Chart */
        <div className="space-y-2">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weekData}
                margin={{ top: 12, right: 6, left: -26, bottom: 0 }}
                onClick={(e: any) => {
                  if (e && e.activePayload && e.activePayload[0]) {
                    onSelectDate(e.activePayload[0].payload.dateISO);
                  }
                }}
              >
                <XAxis
                  dataKey="dayName"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "var(--text-tertiary)", fontWeight: 700 }}
                  dy={4}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "var(--text-tertiary)" }}
                  domain={[0, Math.max(goals.calories * 1.25, ...weekData.map((d) => d.calories), 2000)]}
                  tickFormatter={(v: any) => `${Math.round(Number(v) / 1000)}k`}
                />
                <ReferenceLine
                  y={goals.calories}
                  stroke="var(--accent-orange)"
                  strokeDasharray="3 3"
                  strokeOpacity={0.6}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-2)", opacity: 0.5, radius: 8 }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload as DayCalorieData;
                      return (
                        <div className="rounded-xl bg-surface border border-border/80 shadow-lg p-2.5 text-[11.5px] space-y-1">
                          <p className="font-bold text-text-primary">{data.dateISO}</p>
                          <p className="text-orange font-bold">{data.calories} kcal</p>
                          <div className="flex gap-2 text-text-secondary text-[10px]">
                            <span>P: {data.protein}g</span>
                            <span>C: {data.carbs}g</span>
                            <span>F: {data.fat}g</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="calories" radius={[6, 6, 2, 2]} maxBarSize={30}>
                  {weekData.map((entry) => {
                    const isSelected = entry.dateISO === selectedDateISO;
                    const meetsGoal = entry.calories >= goals.calories * 0.85 && entry.calories <= goals.calories * 1.15;
                    const fillColor = isSelected
                      ? "var(--accent-orange)"
                      : meetsGoal
                      ? "var(--accent-carbs)"
                      : entry.calories > 0
                      ? "var(--surface-2)"
                      : "var(--surface-2)";

                    return (
                      <Cell
                        key={entry.dateISO}
                        fill={fillColor}
                        stroke={isSelected ? "var(--text-primary)" : "none"}
                        strokeWidth={isSelected ? 1.5 : 0}
                        className="cursor-pointer transition-all hover:opacity-80"
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-between text-[10.5px] font-semibold text-text-tertiary pt-1 border-t border-border/40">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange" />
              Selected Day
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-carbs" />
              Goal Met
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-orange" />
              Goal Target ({goals.calories})
            </span>
          </div>
        </div>
      ) : (
        /* Macro Distribution Split */
        <div className="space-y-3 pt-1">
          {/* Stacked Proportional Bar */}
          <div className="h-4 w-full rounded-full overflow-hidden flex bg-surface-2 p-0.5 border border-border/40">
            <div
              className="h-full rounded-l-full bg-protein transition-all duration-700"
              style={{ width: `${macroCalories.proteinPct}%` }}
              title={`Protein: ${macroCalories.proteinPct}%`}
            />
            <div
              className="h-full bg-carbs transition-all duration-700"
              style={{ width: `${macroCalories.carbsPct}%` }}
              title={`Carbs: ${macroCalories.carbsPct}%`}
            />
            <div
              className="h-full rounded-r-full bg-fat transition-all duration-700"
              style={{ width: `${macroCalories.fatPct}%` }}
              title={`Fat: ${macroCalories.fatPct}%`}
            />
          </div>

          {/* Macro Breakdown Cards */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-surface-2 p-2.5 text-center border border-border/30">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-protein mb-1">
                <Beef size={12} /> Protein
              </span>
              <p className="tabular text-[16px] font-black text-text-primary leading-tight">
                {macroCalories.proteinPct}%
              </p>
              <p className="text-[10px] text-text-tertiary mt-0.5">
                {weeklyTotals.loggedDays > 0 ? Math.round(weeklyTotals.protein / weeklyTotals.loggedDays) : 0}g / day
              </p>
            </div>

            <div className="rounded-xl bg-surface-2 p-2.5 text-center border border-border/30">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-carbs mb-1">
                <Wheat size={12} /> Carbs
              </span>
              <p className="tabular text-[16px] font-black text-text-primary leading-tight">
                {macroCalories.carbsPct}%
              </p>
              <p className="text-[10px] text-text-tertiary mt-0.5">
                {weeklyTotals.loggedDays > 0 ? Math.round(weeklyTotals.carbs / weeklyTotals.loggedDays) : 0}g / day
              </p>
            </div>

            <div className="rounded-xl bg-surface-2 p-2.5 text-center border border-border/30">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-fat mb-1">
                <Droplet size={12} /> Fat
              </span>
              <p className="tabular text-[16px] font-black text-text-primary leading-tight">
                {macroCalories.fatPct}%
              </p>
              <p className="text-[10px] text-text-tertiary mt-0.5">
                {weeklyTotals.loggedDays > 0 ? Math.round(weeklyTotals.fat / weeklyTotals.loggedDays) : 0}g / day
              </p>
            </div>
          </div>

          <p className="text-[11px] text-text-tertiary text-center leading-relaxed">
            Target ratio: <strong>25-30%</strong> Protein · <strong>45-50%</strong> Carbs · <strong>25-30%</strong> Healthy Fats
          </p>
        </div>
      )}
    </div>
  );
}
