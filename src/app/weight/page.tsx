"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Scale, TrendingUp, Check, Plus, Target, HeartPulse } from "lucide-react";
import Link from "next/link";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useMealStore } from "@/lib/meal-store";

function bmiCategory(bmi: number) {
  if (bmi < 18.5) return { label: "Underweight", color: "#4FA8FF", bg: "rgba(79,168,255,0.15)" };
  if (bmi < 25)   return { label: "Healthy",     color: "#34C48D", bg: "rgba(52,196,141,0.15)" };
  if (bmi < 30)   return { label: "Overweight",  color: "#F07020", bg: "rgba(240,112,32,0.15)" };
  return               { label: "Obese",         color: "#FF6B62", bg: "rgba(255,107,98,0.15)" };
}

export default function WeightPage() {
  const { weightEntries, targetWeight, addWeightEntry, heightCm } = useMealStore();

  const [weightInput, setWeightInput] = useState("");
  const [saving, setSaving]           = useState(false);
  const [saved, setSaved]             = useState(false);
  const [timeFilter, setTimeFilter]   = useState<"Weekly" | "Monthly">("Weekly");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const w = parseFloat(weightInput);
    if (!w || w < 20 || w > 300) return;
    setSaving(true);
    await addWeightEntry(w);
    setSaving(false);
    setSaved(true);
    setWeightInput("");
    setTimeout(() => {
      setSaved(false);
    }, 1800);
  }

  const latest = weightEntries.at(-1);
  const chartEntries = weightEntries.slice(timeFilter === "Weekly" ? -7 : -30);

  // BMI calculation
  const bmi = latest?.bmi ?? (latest && heightCm ? Number((latest.weightKg / Math.pow(heightCm / 100, 2)).toFixed(1)) : 0);
  const bmiCat = bmiCategory(bmi);
  const bmiPct = Math.min(Math.max((bmi - 15) / (35 - 15), 0), 1) * 100;

  // Weight goal diff
  const weightDiff = latest && targetWeight ? (latest.weightKg - targetWeight).toFixed(1) : null;
  const progressPct = targetWeight && latest ? Math.min(Math.round((latest.weightKg / targetWeight) * 100), 100) : 0;

  return (
    <div className="space-y-6 pb-12">
      {/* ── Top Header ── */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="h-10 w-10 flex items-center justify-center rounded-2xl bg-surface border border-border shadow-xs hover:bg-surface-2 transition-all active:scale-95"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft size={18} className="text-text-primary" />
          </Link>
          <div>
            <h1 className="text-[22px] md:text-[28px] font-black text-text-primary tracking-tight">
              Weight & Goals
            </h1>
            <p className="text-[12px] text-text-tertiary">
              Track body weight progress, BMI trends, and target milestones
            </p>
          </div>
        </div>

        <Link
          href="/profile/goals"
          className="h-10 px-4 rounded-2xl bg-surface border border-border shadow-xs text-[12px] font-bold text-text-primary flex items-center gap-2 hover:bg-surface-2 transition-all active:scale-95"
        >
          <Target size={14} className="text-orange" />
          <span className="hidden sm:inline">Edit Target Goals</span>
          <span className="sm:hidden">Goals</span>
        </Link>
      </div>

      {/* ── Top 4-Column Stat Metrics Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Current Weight */}
        <div className="rounded-3xl bg-surface border border-border/60 p-4 shadow-card">
          <p className="text-[11.5px] font-bold text-text-tertiary uppercase tracking-wider mb-1">
            Current Weight
          </p>
          <div className="flex items-baseline gap-1">
            <span className="tabular text-[26px] font-black text-text-primary leading-tight">
              {latest ? latest.weightKg : "--"}
            </span>
            <span className="text-[13px] font-bold text-text-tertiary">kg</span>
          </div>
          <p className="text-[11px] text-text-secondary mt-1">
            {latest ? `Recorded on ${new Date(latest.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}` : "No entries yet"}
          </p>
        </div>

        {/* Target Weight */}
        <div className="rounded-3xl bg-surface border border-border/60 p-4 shadow-card">
          <p className="text-[11.5px] font-bold text-text-tertiary uppercase tracking-wider mb-1">
            Goal Target
          </p>
          <div className="flex items-baseline gap-1">
            <span className="tabular text-[26px] font-black text-orange leading-tight">
              {targetWeight ? targetWeight : "--"}
            </span>
            <span className="text-[13px] font-bold text-text-tertiary">kg</span>
          </div>
          <p className="text-[11px] text-text-secondary mt-1">
            {weightDiff ? (
              Number(weightDiff) > 0 ? `${weightDiff} kg to lose` : `${Math.abs(Number(weightDiff))} kg to gain`
            ) : "Set target in profile"}
          </p>
        </div>

        {/* BMI & Status */}
        <div className="rounded-3xl bg-surface border border-border/60 p-4 shadow-card">
          <p className="text-[11.5px] font-bold text-text-tertiary uppercase tracking-wider mb-1">
            Body Mass Index
          </p>
          <div className="flex items-baseline gap-2">
            <span className="tabular text-[26px] font-black text-text-primary leading-tight">
              {bmi || "--"}
            </span>
            {bmi > 0 && (
              <span
                className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: bmiCat.bg, color: bmiCat.color }}
              >
                {bmiCat.label}
              </span>
            )}
          </div>
          <p className="text-[11px] text-text-secondary mt-1">
            {heightCm ? `Calculated from ${heightCm}cm height` : "Set height in profile"}
          </p>
        </div>

        {/* Logging Frequency */}
        <div className="rounded-3xl bg-surface border border-border/60 p-4 shadow-card">
          <p className="text-[11.5px] font-bold text-text-tertiary uppercase tracking-wider mb-1">
            Total Logged
          </p>
          <div className="flex items-baseline gap-1">
            <span className="tabular text-[26px] font-black text-text-primary leading-tight">
              {weightEntries.length}
            </span>
            <span className="text-[13px] font-bold text-text-tertiary">entries</span>
          </div>
          <p className="text-[11px] text-text-secondary mt-1">
            {timeFilter === "Weekly" ? "Past 7 entries shown" : "Past 30 entries shown"}
          </p>
        </div>
      </div>

      {/* ── Main Responsive 2-Column Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Col 1-8): Interactive Progress Chart */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl bg-surface border border-border/60 p-5 md:p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-black text-text-primary">Weight Trend Chart</h2>
                <p className="text-[12px] text-text-tertiary">Continuous body weight progression</p>
              </div>

              {/* Timeframe switcher */}
              <div className="flex rounded-xl bg-surface-2 p-1 border border-border/50 text-[12px] font-bold">
                {(["Weekly", "Monthly"] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setTimeFilter(mode)}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      timeFilter === mode ? "bg-orange text-white shadow-xs" : "text-text-tertiary hover:text-text-primary"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {chartEntries.length === 0 ? (
              <div className="py-20 text-center border border-dashed border-border/70 rounded-2xl">
                <Scale size={32} className="text-text-tertiary mx-auto mb-2" />
                <p className="text-[14px] text-text-secondary font-semibold">No weight records yet</p>
                <p className="text-[12px] text-text-tertiary mt-1">Log your weight on the right to start plotting.</p>
              </div>
            ) : (
              <div className="h-[300px] md:h-[340px] w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartEntries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-orange)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="var(--accent-orange)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--text-tertiary)", fontWeight: 600 }}
                      tickFormatter={(val: any) => {
                        const d = new Date(String(val));
                        return isNaN(d.getTime()) ? String(val) : d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
                      }}
                      dy={10}
                    />
                    <YAxis
                      domain={["dataMin - 1", "dataMax + 1"]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--text-tertiary)", fontWeight: 600 }}
                      tickFormatter={(val: any) => `${Math.round(Number(val) || 0)} kg`}
                    />
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" opacity={0.6} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "14px",
                        border: "1px solid var(--border)",
                        background: "var(--surface)",
                        boxShadow: "0 10px 25px -5px rgba(0,0,0,0.3)",
                        padding: "8px 12px",
                      }}
                      labelStyle={{ color: "var(--text-tertiary)", fontSize: "11px", marginBottom: "4px" }}
                      itemStyle={{ color: "var(--accent-orange)", fontWeight: "bold", fontSize: "14px" }}
                      formatter={(val: any) => [`${val} kg`, "Weight"]}
                      labelFormatter={(lbl: any) => {
                        const d = new Date(String(lbl));
                        return isNaN(d.getTime()) ? String(lbl) : d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="weightKg"
                      stroke="var(--accent-orange)"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#weightGrad)"
                      activeDot={{ r: 6, fill: "var(--accent-orange)", stroke: "var(--surface)", strokeWidth: 2 }}
                      dot={{ r: 4, fill: "var(--surface)", stroke: "var(--accent-orange)", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Col 9-12): Log Form & BMI Details */}
        <div className="lg:col-span-4 space-y-6">
          {/* Quick Log Weight Card */}
          <div className="rounded-3xl bg-surface border border-border/60 p-5 shadow-card space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-xl bg-orange/15 text-orange flex items-center justify-center">
                <Scale size={16} />
              </span>
              <div>
                <h3 className="text-[15px] font-bold text-text-primary leading-tight">Log Today&apos;s Weight</h3>
                <p className="text-[11px] text-text-tertiary">Quick 1-tap sync</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="300"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder={latest ? String(latest.weightKg) : "e.g. 72.5"}
                  className="w-full rounded-2xl bg-surface-2 border border-border/70 px-4 py-3 text-[16px] font-bold text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-orange/60 tabular"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-text-tertiary pointer-events-none">
                  kg
                </span>
              </div>

              <button
                type="submit"
                disabled={saving || !weightInput}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-md disabled:opacity-40 active:scale-95 transition-all"
                style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
              >
                {saved ? (
                  <>
                    <Check size={16} strokeWidth={2.5} />
                    <span>Saved!</span>
                  </>
                ) : saving ? (
                  <span>Saving…</span>
                ) : (
                  <>
                    <Plus size={16} strokeWidth={2.5} />
                    <span>Record Weight</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* BMI Card */}
          <div className="rounded-3xl bg-surface border border-border/60 p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-bold text-text-primary">BMI Scale & Range</p>
              <span className="text-[11px] font-semibold text-text-tertiary">{heightCm} cm height</span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="tabular text-[36px] font-black text-text-primary leading-none">
                {bmi || "--"}
              </span>
              {bmi > 0 && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                  style={{ backgroundColor: bmiCat.bg, color: bmiCat.color }}
                >
                  {bmiCat.label}
                </span>
              )}
            </div>

            {/* Gradient Slider Bar */}
            <div className="relative h-2.5 rounded-full w-full bg-surface-2 overflow-visible" style={{ background: "linear-gradient(90deg, #4FA8FF 0%, #34C48D 33%, #F07020 66%, #FF6B62 100%)" }}>
              {bmi > 0 && (
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-5 w-2 rounded-full bg-white shadow-md border border-black/20"
                  style={{ left: `calc(${bmiPct}% - 4px)` }}
                />
              )}
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="flex items-center gap-1.5 text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-[#4FA8FF]" />
                <span>&lt; 18.5 Underweight</span>
              </div>
              <div className="flex items-center gap-1.5 text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-[#34C48D]" />
                <span>18.5 - 24.9 Healthy</span>
              </div>
              <div className="flex items-center gap-1.5 text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-[#F07020]" />
                <span>25 - 29.9 Overweight</span>
              </div>
              <div className="flex items-center gap-1.5 text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-[#FF6B62]" />
                <span>30+ Obese</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
