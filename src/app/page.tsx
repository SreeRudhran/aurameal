"use client";

import Link from "next/link";
import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell, ChevronRight, Droplet, Plus, RefreshCw, Flame, Sparkles, ArrowRight } from "lucide-react";
import { MacroRings } from "@/components/dashboard/macro-rings";
import { MealCard } from "@/components/dashboard/meal-card";
import { WeeklyRings } from "@/components/dashboard/weekly-rings";
import { QuickFavorites } from "@/components/dashboard/quick-favorites";
import { AppleHealthCard } from "@/components/dashboard/apple-health-card";
import { NutritionCharts } from "@/components/dashboard/nutrition-charts";
import { AISummaryModal } from "@/components/dashboard/ai-summary-modal";
import { useMealStore } from "@/lib/meal-store";
import { UserMenu } from "@/components/layout/user-menu";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function getTodayLocalDateISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function DashboardPage() {
  const router = useRouter();
  const {
    user, meals, goals, waterIntake, addWater, resetWater,
    latestWeightEntry, loggingStreak, getMealsForDate, getTotalsForDate
  } = useMealStore();

  const todayISO = useMemo(() => getTodayLocalDateISO(), []);
  const [selectedDateISO, setSelectedDateISO] = useState<string>(todayISO);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [greeting, setGreeting] = useState("Welcome");

  useEffect(() => {
    setMounted(true);
    setGreeting(getGreeting());
  }, []);

  useEffect(() => {
    // If not logged in, redirect to login page immediately
    if (user === null) {
      router.push("/login");
    }
  }, [user, router]);

  const activeMeals = useMemo(() => getMealsForDate(selectedDateISO), [getMealsForDate, selectedDateISO]);
  const activeTotals = useMemo(() => getTotalsForDate(selectedDateISO), [getTotalsForDate, selectedDateISO]);

  const dateLabel = useMemo(() => {
    if (selectedDateISO === todayISO) return "Today";
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (selectedDateISO === yesterday.toISOString().split("T")[0]) return "Yesterday";

    const d = new Date(selectedDateISO);
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  }, [selectedDateISO, todayISO]);

  // Dynamic AI Insight for selected date
  const aiInsight = useMemo(() => {
    if (activeMeals.length === 0) {
      return selectedDateISO === todayISO
        ? "No meals logged yet today. Tap '+' to start tracking!"
        : `No meals were logged for ${dateLabel}.`;
    }
    if (activeTotals.calories >= goals.calories) {
      return `On ${dateLabel}, you reached 100%+ of your daily energy goal (${activeTotals.calories} kcal)! 🎉`;
    }
    if (activeTotals.protein >= goals.protein) {
      return `Awesome job on ${dateLabel}! You hit your daily protein target of ${goals.protein}g! 💪`;
    }
    const rem = Math.max(0, goals.calories - activeTotals.calories);
    return `${activeMeals.length} meal(s) logged on ${dateLabel} · ${rem} kcal remaining.`;
  }, [activeMeals, activeTotals, goals, selectedDateISO, todayISO, dateLabel]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin h-7 w-7 border-2 border-orange border-t-transparent rounded-full" />
      </div>
    );
  }

  const waterPct = Math.min(waterIntake / goals.water, 1);
  const waterLiters = (waterIntake / 1000).toFixed(1);
  const goalLiters  = (goals.water   / 1000).toFixed(1);

  return (
    <div className="space-y-6">
      {/* ── Top header ── */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <UserMenu />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold text-text-secondary">
                {mounted ? new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "Today"}
              </span>
              {loggingStreak > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-orange/15 text-orange border border-orange/20">
                  <Flame size={12} className="fill-orange text-orange" />
                  {loggingStreak} Day Streak
                </span>
              )}
            </div>
            <h1 className="text-[24px] md:text-[28px] font-black text-text-primary leading-tight mt-0.5">
              {greeting} 👋
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsSummaryOpen(true)}
            className="h-10 px-3.5 rounded-2xl bg-surface border border-border shadow-card hover:bg-surface-2 transition-all flex items-center gap-2 text-[12.5px] font-bold text-text-primary active:scale-95 group relative"
            title="AI Daily Coach Summary"
            aria-label="Open AI Daily Nutrition Coach Report"
          >
            <Sparkles size={16} className="text-orange group-hover:rotate-12 transition-transform" />
            <span className="hidden sm:inline">AI Daily Coach</span>
            <span className="h-2 w-2 rounded-full bg-orange animate-pulse" />
          </button>
        </div>
      </div>

      {/* ── Responsive Grid Layout (1-Col on Mobile, 2-Col on Desktop) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Left Column: Activity, Trends, & Meal Timeline ── */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Weekly Activity Rings */}
          <section>
            <WeeklyRings
              meals={meals}
              goalCalories={goals.calories}
              selectedDateISO={selectedDateISO}
              onSelectDate={setSelectedDateISO}
            />
          </section>

          {/* Dynamic AI Insight Banner */}
          <section>
            <button
              onClick={() => setIsSummaryOpen(true)}
              className="w-full text-left px-4 py-3.5 rounded-2xl flex items-center justify-between gap-3 bg-orange/10 border border-orange/20 shadow-xs hover:bg-orange/15 transition-all active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0">
                <Sparkles size={17} className="text-orange shrink-0 mt-0.5" />
                <p className="text-[13px] text-text-secondary leading-relaxed line-clamp-2">
                  <span className="font-bold text-orange">AI Coach · </span>
                  {aiInsight}
                </p>
              </div>
              <span className="shrink-0 text-[11.5px] font-bold text-orange flex items-center gap-0.5">
                Full Report <ChevronRight size={14} />
              </span>
            </button>
          </section>

          {/* Nutrition & Calorie Trends */}
          <section>
            <NutritionCharts
              meals={meals}
              goals={goals}
              selectedDateISO={selectedDateISO}
              onSelectDate={setSelectedDateISO}
            />
          </section>

          {/* Active Date Meals Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[18px] font-black text-text-primary">
                  {selectedDateISO === todayISO ? "Today's Meals" : `${dateLabel}'s Meals`}
                </h2>
                <p className="text-[12px] text-text-tertiary">
                  {activeMeals.length} meal(s) logged · {activeTotals.calories} kcal total
                </p>
              </div>
              <Link href="/history" className="flex items-center gap-0.5 text-[13px] font-semibold text-orange hover:underline">
                View History <ChevronRight size={14} />
              </Link>
            </div>

            {activeMeals.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border/70 py-14 text-center bg-surface/30">
                <p className="text-[14px] text-text-secondary mb-3">No meals logged for {dateLabel.toLowerCase()}.</p>
                {selectedDateISO === todayISO && (
                  <Link
                    href="/log"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-bold text-white bg-orange shadow-md hover:bg-orange-h active:scale-95 transition-all"
                  >
                    <Plus size={15} />
                    Log your first meal
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
                {activeMeals.map((meal) => (
                  <MealCard key={meal.id} meal={meal} />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ── Right Column: Energy Rings, Health, Water & Weight ── */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* Macro Concentric Rings Card */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-5 space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-bold text-text-primary">Energy & Macros</p>
              <span className="text-[11px] font-semibold text-text-tertiary">{dateLabel}</span>
            </div>

            <div className="flex justify-center py-2">
              <MacroRings
                calories={{ consumed: activeTotals.calories, goal: goals.calories }}
                protein={{ value: activeTotals.protein, goal: goals.protein }}
                carbs={{ value: activeTotals.carbs, goal: goals.carbs }}
                size={230}
              />
            </div>

            {/* Macro pills */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: "Protein", value: activeTotals.protein, goal: goals.protein, unit: "g", color: "var(--accent-protein)" },
                { label: "Carbs",   value: activeTotals.carbs,   goal: goals.carbs,   unit: "g", color: "var(--accent-carbs)"  },
                { label: "Fat",     value: activeTotals.fat,      goal: goals.fat,     unit: "g", color: "var(--accent-fat)"    },
              ].map(({ label, value, goal, unit, color }) => (
                <div key={label} className="rounded-2xl bg-surface-2/80 border border-border/40 p-2.5 text-center shadow-xs">
                  <div className="h-1 rounded-full bg-surface mb-2 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(value / goal, 1) * 100}%`, backgroundColor: color }} />
                  </div>
                  <p className="tabular text-[15px] font-bold text-text-primary leading-tight">{value}<span className="text-[10px] font-medium text-text-tertiary ml-0.5">{unit}</span></p>
                  <p className="text-[10px] text-text-tertiary mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Favorites 1-tap re-logging */}
          <section>
            <QuickFavorites />
          </section>

          {/* Apple Health Activity Widget */}
          <section>
            <AppleHealthCard />
          </section>

          {/* Water card */}
          <section>
            <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="h-8 w-8 flex items-center justify-center rounded-2xl bg-protein/15 text-protein">
                    <Droplet size={16} />
                  </span>
                  <div>
                    <p className="text-[14px] font-bold text-text-primary leading-none">Water Intake</p>
                    <p className="text-[11px] text-text-tertiary mt-0.5">{waterLiters} of {goalLiters} L target</p>
                  </div>
                </div>
                {waterIntake > 0 && selectedDateISO === todayISO && (
                  <button onClick={resetWater} className="h-7 w-7 flex items-center justify-center rounded-full bg-surface-2 text-text-tertiary hover:text-text-primary transition-colors" title="Reset water">
                    <RefreshCw size={12} />
                  </button>
                )}
              </div>

              {/* Progress bar */}
              <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
                <div className="h-full rounded-full bg-protein transition-all duration-700" style={{ width: `${waterPct * 100}%` }} />
              </div>

              {/* Quick add buttons */}
              {selectedDateISO === todayISO && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[150, 250, 500].map((ml) => (
                    <button
                      key={ml}
                      onClick={() => addWater(ml)}
                      className="flex items-center justify-center gap-1 rounded-xl py-2 text-[12px] font-semibold bg-surface-2 text-text-primary border border-border/40 hover:bg-surface-2/70 active:scale-95 transition-all"
                    >
                      <Plus size={11} className="text-protein" />
                      {ml}ml
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Weight / BMI Card */}
          <section>
            <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-4 flex items-center justify-between">
              <div>
                <p className="text-[11.5px] text-text-secondary font-medium mb-0.5">Current weight</p>
                <p className="tabular text-[22px] font-black text-text-primary leading-none">
                  {latestWeightEntry.weightKg > 0 ? latestWeightEntry.weightKg : "--"}
                  <span className="text-[12px] font-medium text-text-secondary ml-1">kg</span>
                </p>
              </div>
              <div className="h-9 w-px bg-border/60 mx-2" />
              <div>
                <p className="text-[11.5px] text-text-secondary font-medium mb-0.5">BMI</p>
                <p className="tabular text-[22px] font-black text-text-primary leading-none">
                  {latestWeightEntry.bmi ?? "--"}
                </p>
              </div>
              <Link
                href="/weight"
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-bold text-orange bg-orange/10 hover:bg-orange/20 transition-all ml-auto"
              >
                Log <ChevronRight size={13} />
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* ── AI Daily Summary Modal ── */}
      <AISummaryModal
        isOpen={isSummaryOpen}
        onClose={() => setIsSummaryOpen(false)}
        meals={activeMeals}
        totals={activeTotals}
        goals={goals}
        dateLabel={dateLabel}
        dateISO={selectedDateISO}
        userEmail={user.email ?? null}
      />
    </div>
  );
}
