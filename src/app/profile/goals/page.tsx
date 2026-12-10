"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Target, Droplet, Flame, Beef, Wheat, Activity, Sliders, Check } from "lucide-react";
import { useMealStore } from "@/lib/meal-store";

const MACRO_PRESETS = [
  { name: "Balanced", carbs: 45, protein: 25, fat: 30 },
  { name: "High Protein", carbs: 35, protein: 40, fat: 25 },
  { name: "Low Carb", carbs: 15, protein: 30, fat: 55 },
  { name: "Athletic", carbs: 55, protein: 25, fat: 20 },
] as const;

export default function GoalsPage() {
  const router = useRouter();
  const { goals, updateGoals, targetWeight, updateTargetWeight } = useMealStore();

  const [localGoals, setLocalGoals] = useState(goals);
  const [localTargetWeight, setLocalTargetWeight] = useState(targetWeight || "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLocalGoals(goals);
    setLocalTargetWeight(targetWeight || "");
  }, [goals, targetWeight]);

  const currentTotalKcal = (localGoals.protein * 4) + (localGoals.carbs * 4) + (localGoals.fat * 9) || 1;
  const proteinPct = Math.round(((localGoals.protein * 4) / currentTotalKcal) * 100);
  const carbsPct = Math.round(((localGoals.carbs * 4) / currentTotalKcal) * 100);
  const fatPct = Math.round(((localGoals.fat * 9) / currentTotalKcal) * 100);

  function applyPreset(preset: typeof MACRO_PRESETS[number]) {
    const cals = localGoals.calories || 2000;
    const proteinG = Math.round((cals * (preset.protein / 100)) / 4);
    const carbsG = Math.round((cals * (preset.carbs / 100)) / 4);
    const fatG = Math.round((cals * (preset.fat / 100)) / 9);

    setLocalGoals((prev) => ({
      ...prev,
      protein: proteinG,
      carbs: carbsG,
      fat: fatG,
    }));
  }

  function handleSave() {
    updateGoals(localGoals);
    const tw = Number(localTargetWeight);
    if (tw > 0) updateTargetWeight(tw);
    setSaved(true);
    setTimeout(() => {
      router.back();
    }, 600);
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* ── Top Header ── */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="h-10 w-10 flex items-center justify-center rounded-2xl bg-surface border border-border shadow-xs hover:bg-surface-2 transition-all active:scale-95"
            aria-label="Go back"
          >
            <ArrowLeft size={18} className="text-text-primary" />
          </button>
          <div>
            <h1 className="text-[22px] md:text-[28px] font-black text-text-primary tracking-tight">
              Target Nutritional Goals
            </h1>
            <p className="text-[12px] text-text-tertiary">
              Customize your daily energy, macronutrient splits, hydration & weight targets
            </p>
          </div>
        </div>

        <button
          onClick={handleSave}
          className="h-10 px-6 rounded-2xl text-[13px] font-bold text-white flex items-center gap-2 shadow-md active:scale-95 transition-all"
          style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
        >
          <Check size={16} strokeWidth={2.5} />
          <span>{saved ? "Saved!" : "Save Goals"}</span>
        </button>
      </div>

      {/* ── Responsive 2-Column Grid Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Col 1-5): Target Weight & Hydration */}
        <div className="lg:col-span-5 space-y-6">
          {/* Body Weight Target Card */}
          <div className="rounded-3xl p-5 md:p-6 border border-border/50 shadow-card bg-surface space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-orange/15 text-orange flex items-center justify-center">
                <Target size={20} />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-text-primary">Target Body Weight</h3>
                <p className="text-[11.5px] text-text-tertiary">Long term health goal</p>
              </div>
            </div>

            <div>
              <label className="text-[11.5px] text-text-tertiary font-bold uppercase tracking-wider mb-1.5 block">
                Target Weight (kg)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.5"
                  value={localTargetWeight}
                  onChange={(e) => setLocalTargetWeight(e.target.value)}
                  placeholder="e.g. 70.0"
                  className="w-full rounded-2xl border border-border/70 bg-surface-2 px-4 py-3 text-[16px] font-bold text-text-primary focus:outline-none focus:border-orange/60 transition-colors tabular"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-text-tertiary">
                  kg
                </span>
              </div>
            </div>
          </div>

          {/* Hydration Goal Card */}
          <div className="rounded-3xl p-5 md:p-6 border border-border/50 shadow-card bg-surface space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-protein/15 text-protein flex items-center justify-center">
                <Droplet size={20} />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-text-primary">Daily Water Target</h3>
                <p className="text-[11.5px] text-text-tertiary">Optimal hydration for metabolic health</p>
              </div>
            </div>

            <div>
              <label className="text-[11.5px] text-text-tertiary font-bold uppercase tracking-wider mb-1.5 block">
                Target Volume (ml)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="100"
                  value={localGoals.water || ""}
                  onChange={(e) => setLocalGoals({ ...localGoals, water: Number(e.target.value) })}
                  placeholder="e.g. 2500"
                  className="w-full rounded-2xl border border-border/70 bg-surface-2 px-4 py-3 text-[16px] font-bold text-text-primary focus:outline-none focus:border-protein/60 transition-colors tabular"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-text-tertiary">
                  ml ({(Number(localGoals.water || 0) / 1000).toFixed(1)} L)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (Col 6-12): Energy & Macronutrient Splits */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl p-5 md:p-6 border border-border/50 shadow-card bg-surface space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-orange/15 text-orange flex items-center justify-center">
                  <Flame size={20} />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-text-primary">Daily Calories & Macro Split</h3>
                  <p className="text-[11.5px] text-text-tertiary">Target nutritional balance</p>
                </div>
              </div>

              <span className="text-[12px] font-bold text-orange px-3 py-1 rounded-full bg-orange/10 border border-orange/20">
                {carbsPct}% C · {proteinPct}% P · {fatPct}% F
              </span>
            </div>

            {/* Total Daily Calorie Input */}
            <div>
              <label className="text-[11.5px] text-text-tertiary font-bold uppercase tracking-wider mb-1.5 block">
                Total Calories Target (kcal)
              </label>
              <input
                type="number"
                step="50"
                value={localGoals.calories || ""}
                onChange={(e) => setLocalGoals({ ...localGoals, calories: Number(e.target.value) })}
                className="w-full rounded-2xl border border-border/70 bg-surface-2 px-4 py-3 text-[16px] font-bold text-text-primary focus:outline-none focus:border-orange/60 transition-colors tabular"
              />
            </div>

            {/* Macro Ratio Presets */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders size={13} className="text-orange" />
                  Auto-Calculate Macro Split Presets
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {MACRO_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="p-3 rounded-2xl bg-surface-2 border border-border/60 hover:border-orange/50 hover:bg-surface-2/80 text-left active:scale-95 transition-all group"
                  >
                    <p className="text-[12.5px] font-bold text-text-primary group-hover:text-orange transition-colors">
                      {p.name}
                    </p>
                    <p className="text-[10px] text-text-tertiary mt-0.5">
                      {p.carbs}% C · {p.protein}% P · {p.fat}% F
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Granular Macro Inputs */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {/* Protein */}
              <div className="rounded-2xl bg-surface-2 border border-border/60 p-3.5 space-y-1">
                <label className="text-[11px] font-bold text-protein uppercase tracking-wider flex items-center justify-between">
                  <span>Protein</span>
                  <span>{proteinPct}%</span>
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={localGoals.protein || ""}
                    onChange={(e) => setLocalGoals({ ...localGoals, protein: Number(e.target.value) })}
                    className="w-full bg-transparent text-[18px] font-black text-text-primary focus:outline-none tabular"
                  />
                  <span className="text-[11px] text-text-tertiary">g</span>
                </div>
              </div>

              {/* Carbs */}
              <div className="rounded-2xl bg-surface-2 border border-border/60 p-3.5 space-y-1">
                <label className="text-[11px] font-bold text-carbs uppercase tracking-wider flex items-center justify-between">
                  <span>Carbs</span>
                  <span>{carbsPct}%</span>
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={localGoals.carbs || ""}
                    onChange={(e) => setLocalGoals({ ...localGoals, carbs: Number(e.target.value) })}
                    className="w-full bg-transparent text-[18px] font-black text-text-primary focus:outline-none tabular"
                  />
                  <span className="text-[11px] text-text-tertiary">g</span>
                </div>
              </div>

              {/* Fat */}
              <div className="rounded-2xl bg-surface-2 border border-border/60 p-3.5 space-y-1">
                <label className="text-[11px] font-bold text-fat uppercase tracking-wider flex items-center justify-between">
                  <span>Fat</span>
                  <span>{fatPct}%</span>
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={localGoals.fat || ""}
                    onChange={(e) => setLocalGoals({ ...localGoals, fat: Number(e.target.value) })}
                    className="w-full bg-transparent text-[18px] font-black text-text-primary focus:outline-none tabular"
                  />
                  <span className="text-[11px] text-text-tertiary">g</span>
                </div>
              </div>
            </div>

            {/* Fiber */}
            <div>
              <label className="text-[11.5px] text-text-tertiary font-bold uppercase tracking-wider mb-1.5 block">
                Daily Dietary Fiber (g)
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={localGoals.fiber || ""}
                  onChange={(e) => setLocalGoals({ ...localGoals, fiber: Number(e.target.value) })}
                  placeholder="e.g. 30"
                  className="w-full rounded-2xl border border-border/70 bg-surface-2 px-4 py-3 text-[16px] font-bold text-text-primary focus:outline-none focus:border-orange/60 transition-colors tabular"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-text-tertiary">
                  g
                </span>
              </div>
            </div>

            {/* Bottom Save CTA on Mobile */}
            <div className="pt-2 sm:hidden">
              <button
                onClick={handleSave}
                className="w-full py-4 rounded-2xl text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all"
                style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
              >
                <Check size={18} strokeWidth={2.5} />
                <span>{saved ? "Saved!" : "Save Goals"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
