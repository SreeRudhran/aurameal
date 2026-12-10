"use client";

import { useMemo, useState } from "react";
import { Search, UtensilsCrossed, Flame, Clock, Leaf, Download, Plus } from "lucide-react";
import Link from "next/link";
import { useMealStore } from "@/lib/meal-store";
import type { Meal } from "@/types";

const FILTERS = ["All", "Breakfast", "Lunch", "Dinner", "Snack", "High Protein", "Low Calorie"] as const;

function getLocalDateString(timestamp: string): string {
  if (!timestamp) return "unknown";
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) {
    if (/^\d{4}-\d{2}-\d{2}/.test(timestamp)) {
      return timestamp.split("T")[0].split(" ")[0];
    }
    return "unknown";
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateHeader(dateISO: string): string {
  if (dateISO === "unknown") return "Unknown Date";

  const now = new Date();
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (dateISO === todayISO) return "Today";

  const yest = new Date(now);
  yest.setDate(yest.getDate() - 1);
  const yesterdayISO = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, "0")}-${String(yest.getDate()).padStart(2, "0")}`;
  if (dateISO === yesterdayISO) return "Yesterday";

  const parts = dateISO.split("-").map(Number);
  if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  return dateISO;
}

function getMealTag(meal: Meal): { label: string; color: string; bg: string } {
  const notesLower = (meal.notes || "").toLowerCase();
  const foodLower = (meal.food || "").toLowerCase();

  if (notesLower.includes("breakfast") || foodLower.includes("breakfast")) {
    return { label: "Breakfast", color: "#F07020", bg: "rgba(240,112,32,0.12)" };
  }
  if (notesLower.includes("lunch") || foodLower.includes("lunch")) {
    return { label: "Lunch", color: "#F07020", bg: "rgba(240,112,32,0.12)" };
  }
  if (notesLower.includes("dinner") || foodLower.includes("dinner")) {
    return { label: "Dinner", color: "#9B8FF5", bg: "rgba(155,143,245,0.12)" };
  }

  if (meal.protein >= 25) return { label: "High Protein", color: "#4FA8FF", bg: "rgba(79,168,255,0.12)" };
  if (meal.calories < 300) return { label: "Low Calorie", color: "#34C48D", bg: "rgba(52,196,141,0.12)" };

  const hour = new Date(meal.timestamp).getHours();
  if (hour >= 5 && hour < 11.5) return { label: "Breakfast", color: "#F07020", bg: "rgba(240,112,32,0.12)" };
  if (hour >= 11.5 && hour < 16.5) return { label: "Lunch", color: "#F07020", bg: "rgba(240,112,32,0.12)" };
  if (hour >= 16.5 && hour < 19) return { label: "Snack", color: "#F07020", bg: "rgba(240,112,32,0.10)" };
  return { label: "Dinner", color: "#9B8FF5", bg: "rgba(155,143,245,0.12)" };
}

function getMealTime(iso: string) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function BrowseCard({ meal }: { meal: Meal }) {
  const tag = getMealTag(meal);
  return (
    <Link href={`/meal/${meal.id}`} className="group block">
      <div className="flex items-center gap-3.5 rounded-2xl bg-surface border border-border/50 p-3.5 shadow-card hover:border-orange/50 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
        <div className="h-[74px] w-[74px] shrink-0 rounded-2xl overflow-hidden bg-surface-2 border border-border/40 relative group-hover:scale-102 transition-transform">
          {meal.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={meal.imageUrl} alt={meal.food} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full flex items-center justify-center">
              <UtensilsCrossed size={22} className="text-text-tertiary" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span
              className="inline-block text-[10.5px] font-bold px-2 py-0.5 rounded-full"
              style={{ color: tag.color, backgroundColor: tag.bg }}
            >
              {tag.label}
            </span>
            <span className="text-[11px] text-text-tertiary flex items-center gap-1">
              <Clock size={11} /> {getMealTime(meal.timestamp)}
            </span>
          </div>

          <p className="text-[14px] font-bold text-text-primary truncate leading-snug group-hover:text-orange transition-colors">
            {meal.food}
          </p>

          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
            <span className="flex items-center gap-1 text-[11.5px] font-bold text-orange">
              <Flame size={11.5} /> {meal.calories} kcal
            </span>
            <span className="flex items-center gap-1 text-[11px] text-text-secondary font-medium">
              <Leaf size={11} className="text-protein" /> {meal.protein}g protein
            </span>
            <span className="text-[11px] text-text-tertiary">
              {meal.carbs}g C · {meal.fat}g F
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function HistoryPage() {
  const { meals } = useMealStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const sorted = useMemo(
    () => [...meals].sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp)),
    [meals]
  );

  const filtered = useMemo(() => {
    return sorted.filter((meal) => {
      if (query && !meal.food.toLowerCase().includes(query.toLowerCase())) return false;
      if (filter === "All") return true;
      if (filter === "High Protein") return meal.protein >= 20;
      if (filter === "Low Calorie") return meal.calories < 350;

      const d = new Date(meal.timestamp);
      const hour = !isNaN(d.getTime()) ? d.getHours() : 12;
      const notesLower = (meal.notes || "").toLowerCase();
      const foodLower = (meal.food || "").toLowerCase();

      if (filter === "Breakfast") {
        return (hour >= 5 && hour < 11.5) || notesLower.includes("breakfast") || foodLower.includes("breakfast");
      }
      if (filter === "Lunch") {
        return (hour >= 11.5 && hour < 16.5) || notesLower.includes("lunch") || foodLower.includes("lunch");
      }
      if (filter === "Dinner") {
        return (hour >= 19 || hour < 5) || notesLower.includes("dinner") || foodLower.includes("dinner");
      }
      if (filter === "Snack") {
        return (hour >= 16.5 && hour < 19) || meal.calories < 250 || notesLower.includes("snack") || foodLower.includes("snack");
      }

      return true;
    });
  }, [sorted, query, filter]);

  // Group filtered meals by Local Date ISO (YYYY-MM-DD)
  const dateGroups = useMemo(() => {
    const groupMap = new Map<string, Meal[]>();

    filtered.forEach((meal) => {
      const dateISO = getLocalDateString(meal.timestamp);
      if (!groupMap.has(dateISO)) {
        groupMap.set(dateISO, []);
      }
      groupMap.get(dateISO)!.push(meal);
    });

    const groups: { dateISO: string; meals: Meal[]; totalCalories: number }[] = [];
    groupMap.forEach((mealsList, dateISO) => {
      const totalCalories = mealsList.reduce((sum, m) => sum + (m.calories || 0), 0);
      groups.push({ dateISO, meals: mealsList, totalCalories });
    });

    // Sort date groups descending (newest date first: Today -> Yesterday -> Older)
    groups.sort((a, b) => b.dateISO.localeCompare(a.dateISO));

    return groups;
  }, [filtered]);

  function handleExportCSV() {
    if (meals.length === 0) {
      alert("No meals to export yet!");
      return;
    }
    const headers = ["ID", "Date", "Time", "Food", "Calories (kcal)", "Protein (g)", "Carbs (g)", "Fat (g)", "Fiber (g)", "Sugar (g)", "Notes"];
    const rows = sorted.map((m) => [
      m.id,
      m.timestamp.split("T")[0],
      new Date(m.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      `"${(m.food || "").replace(/"/g, '""')}"`,
      m.calories,
      m.protein,
      m.carbs,
      m.fat,
      m.fiber || 0,
      m.sugar || 0,
      `"${(m.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `aurameal_meals_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1">
        <div>
          <p className="text-[12px] font-semibold text-text-secondary mb-0.5">Browse By Date & Tags</p>
          <h1 className="text-[24px] md:text-[28px] font-black text-text-primary tracking-tight">
            Meal History
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {meals.length > 0 && (
            <button
              onClick={handleExportCSV}
              className="h-10 px-4 rounded-2xl bg-surface border border-border shadow-xs text-[12px] font-bold text-text-primary flex items-center gap-2 hover:bg-surface-2 transition-all active:scale-95"
              title="Export Full History to CSV"
            >
              <Download size={14} className="text-orange" />
              <span>Export CSV</span>
            </button>
          )}

          <Link
            href="/log"
            className="h-10 px-4 rounded-2xl text-[12px] font-bold text-white flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
            style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
          >
            <Plus size={15} strokeWidth={2.5} />
            <span>Log Meal</span>
          </Link>
        </div>
      </div>

      {/* ── Search & Filters Toolbar ── */}
      <div className="space-y-3">
        {/* Search bar */}
        <div className="flex items-center gap-3 rounded-2xl bg-surface border border-border/60 px-4 py-3 shadow-card focus-within:border-orange/60 transition-colors">
          <Search size={17} className="text-text-tertiary shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search meals by name (e.g. eggs, salad, rice)..."
            className="flex-1 bg-transparent text-[14.5px] text-text-primary placeholder:text-text-tertiary focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="text-[11.5px] font-semibold text-text-tertiary hover:text-text-primary px-2 py-0.5 rounded-md bg-surface-2"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
          {FILTERS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-[12.5px] font-bold transition-all active:scale-95 ${
                  active
                    ? "bg-orange text-white shadow-xs"
                    : "bg-surface border border-border/60 text-text-secondary hover:text-text-primary hover:bg-surface-2"
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Content Grouped by Date (Responsive Multicolumn Grid) ── */}
      <div className="space-y-8">
        {dateGroups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border py-16 text-center bg-surface/30 space-y-3">
            <UtensilsCrossed size={36} className="text-text-tertiary mx-auto" />
            <p className="text-[15px] font-bold text-text-primary">No meals found</p>
            <p className="text-[13px] text-text-secondary max-w-sm mx-auto">
              {query || filter !== "All"
                ? "Try clearing your search query or selecting another filter category."
                : "You haven't logged any meals yet. Start tracking to build your nutrition diary!"}
            </p>
            <div className="pt-2">
              <Link
                href="/log"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[13px] font-bold text-white shadow-md active:scale-95 transition-all"
                style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
              >
                <Plus size={15} /> Log your first meal
              </Link>
            </div>
          </div>
        ) : (
          dateGroups.map((group) => (
            <section key={group.dateISO} className="space-y-3">
              {/* Date Header with total summary */}
              <div className="flex items-center justify-between border-b border-border/50 pb-2 px-1">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[17px] font-black text-text-primary">
                    {formatDateHeader(group.dateISO)}
                  </h2>
                  <span className="text-[11.5px] font-semibold text-text-tertiary">
                    {group.meals.length} {group.meals.length === 1 ? "entry" : "entries"}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 text-[12px] font-extrabold text-orange bg-orange/15 px-3 py-1 rounded-full border border-orange/20">
                  <Flame size={13} className="fill-orange text-orange" />
                  {group.totalCalories} kcal
                </span>
              </div>

              {/* Responsive Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {group.meals.map((m) => (
                  <BrowseCard key={m.id} meal={m} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
