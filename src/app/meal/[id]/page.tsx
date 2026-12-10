"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Flame, Beef, Wheat, Droplet, Trash2, Heart, Sparkles, Check, Share2 } from "lucide-react";
import { motion } from "framer-motion";
import { useMealStore } from "@/lib/meal-store";

function MacroDonut({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const total = protein + carbs + fat || 1;
  const size = 160;
  const r = 62;
  const circumference = 2 * Math.PI * r;
  const proteinPct = protein / total;
  const carbsPct   = carbs   / total;
  const fatPct     = fat     / total;

  const segments = [
    { pct: proteinPct, color: "var(--accent-protein)", offset: 0 },
    { pct: carbsPct,   color: "var(--accent-carbs)",   offset: proteinPct },
    { pct: fatPct,     color: "var(--accent-fat)",     offset: proteinPct + carbsPct },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={18} />
          {segments.map((seg, i) => (
            <motion.circle
              key={i}
              cx={size / 2} cy={size / 2} r={r}
              fill="none" stroke={seg.color} strokeWidth={18} strokeLinecap="butt"
              strokeDasharray={`${seg.pct * circumference} ${circumference}`}
              strokeDashoffset={-seg.offset * circumference}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
            />
          ))}
        </svg>
        <div className="absolute text-center">
          <p className="tabular text-[17px] font-black text-text-primary leading-none">
            {protein + carbs + fat}<span className="text-[10px] text-text-tertiary">g</span>
          </p>
          <p className="text-[10px] text-text-tertiary mt-0.5">Total Macros</p>
        </div>
      </div>

      <div className="space-y-3 w-full">
        {[
          { label: "Protein", value: protein, color: "var(--accent-protein)", pct: Math.round(proteinPct * 100) },
          { label: "Carbs",   value: carbs,   color: "var(--accent-carbs)",   pct: Math.round(carbsPct * 100) },
          { label: "Fat",     value: fat,      color: "var(--accent-fat)",     pct: Math.round(fatPct * 100) },
        ].map(({ label, value, color, pct }) => (
          <div key={label} className="space-y-1">
            <div className="flex items-center justify-between text-[12.5px]">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                <span className="text-text-secondary font-medium">{label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="tabular font-bold text-text-primary">{value}g</span>
                <span className="text-[11px] text-text-tertiary">({pct}%)</span>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MealDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { getMealById, removeMeal, toggleFavorite } = useMealStore();

  const meal = getMealById(params.id as string);

  if (!meal) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-5 text-center">
        <p className="text-text-secondary text-[16px] font-semibold">Meal record not found.</p>
        <button
          onClick={() => router.back()}
          className="px-5 py-2.5 rounded-2xl bg-orange text-white text-[13px] font-bold shadow-md hover:bg-orange-h active:scale-95 transition-all"
        >
          ← Return to History
        </button>
      </div>
    );
  }

  const date = new Date(meal.timestamp);
  const dateStr = date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

  const metrics = [
    { label: "Total Calories",  value: `${meal.calories} kcal`, icon: Flame,   color: "text-orange" },
    { label: "Protein",         value: `${meal.protein}g`,      icon: Beef,    color: "text-protein" },
    { label: "Carbohydrates",   value: `${meal.carbs}g`,        icon: Wheat,   color: "text-carbs" },
    { label: "Total Fat",       value: `${meal.fat}g`,          icon: Droplet, color: "text-fat" },
    { label: "Dietary Fiber",   value: `${meal.fiber ?? 0}g`,   icon: null,    color: "text-emerald-500" },
    { label: "Natural Sugar",   value: `${meal.sugar ?? 0}g`,   icon: null,    color: "text-pink-500" },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* ── Top Header ── */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="h-10 w-10 flex items-center justify-center rounded-2xl bg-surface border border-border shadow-xs hover:bg-surface-2 transition-all active:scale-95"
            aria-label="Back to previous page"
          >
            <ArrowLeft size={18} className="text-text-primary" />
          </button>
          <div>
            <h1 className="text-[20px] md:text-[24px] font-black text-text-primary tracking-tight">
              Meal Details
            </h1>
            <div className="flex items-center gap-3 text-[12px] text-text-tertiary">
              <span className="flex items-center gap-1"><Calendar size={12} />{dateStr}</span>
              <span>·</span>
              <span className="flex items-center gap-1"><Clock size={12} />{timeStr}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Favorite Toggle */}
          <button
            onClick={() => toggleFavorite(meal.id)}
            className={`h-10 px-3.5 rounded-2xl border shadow-xs flex items-center gap-1.5 text-[12.5px] font-bold active:scale-95 transition-all ${
              meal.isFavorite
                ? "bg-red-500/10 text-red-500 border-red-500/30"
                : "bg-surface border-border text-text-secondary hover:text-text-primary hover:bg-surface-2"
            }`}
            title={meal.isFavorite ? "Remove from Favorites" : "Add to Quick Favorites"}
          >
            <Heart size={16} className={meal.isFavorite ? "fill-red-500 text-red-500" : ""} />
            <span className="hidden sm:inline">{meal.isFavorite ? "Favorited" : "Favorite"}</span>
          </button>

          {/* Delete Button */}
          <button
            onClick={() => {
              if (confirm("Are you sure you want to delete this meal record?")) {
                removeMeal(meal.id);
                router.push("/history");
              }
            }}
            className="h-10 w-10 flex items-center justify-center rounded-2xl bg-surface border border-border text-danger hover:bg-danger/10 hover:border-danger/30 transition-all active:scale-95"
            title="Delete Meal"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* ── Responsive 2-Column Grid Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ── Left Column (Col 1-5): Image, Headline & AI Confidence ── */}
        <div className="lg:col-span-5 space-y-5">
          {/* Food image or Gourmet placeholder */}
          <div className="rounded-3xl overflow-hidden border border-border/60 shadow-card h-64 md:h-72 relative bg-surface-2">
            {meal.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={meal.imageUrl} alt={meal.food} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-text-tertiary">
                <div className="h-16 w-16 rounded-3xl bg-orange/15 text-orange flex items-center justify-center shadow-inner">
                  <Flame size={32} />
                </div>
                <p className="text-[13px] font-bold text-text-secondary">Logged Meal</p>
              </div>
            )}
          </div>

          {/* Calorie Headline Card */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-5 space-y-2">
            <p className="text-[11.5px] font-bold text-text-tertiary uppercase tracking-wider">
              Total Energy
            </p>
            <motion.p
              className="tabular text-[42px] font-black text-text-primary leading-none"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {meal.calories}
              <span className="text-[20px] font-bold text-orange ml-2">kcal</span>
            </motion.p>
            <h2 className="text-[20px] font-black text-text-primary leading-tight pt-1">
              {meal.food}
            </h2>

            {/* AI Confidence badge if present */}
            {meal.confidence != null && (
              <div className="pt-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-text-tertiary mb-1">
                  <span>AI Estimation Accuracy</span>
                  <span className="text-emerald-500">{meal.confidence}% confident</span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${meal.confidence}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* AI Note Banner */}
          {meal.notes && (
            <div className="rounded-3xl p-4 bg-emerald-500/10 border border-emerald-500/25 space-y-1">
              <p className="text-[11.5px] font-bold text-emerald-500 flex items-center gap-1.5">
                <Sparkles size={13} /> AI Coach Note
              </p>
              <p className="text-[13px] text-text-secondary leading-relaxed">
                {meal.notes}
              </p>
            </div>
          )}
        </div>

        {/* ── Right Column (Col 6-12): Macro Donut & Key Metrics ── */}
        <div className="lg:col-span-7 space-y-6">
          {/* Macro Breakdown Donut */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card p-6 space-y-4">
            <h3 className="text-[16px] font-black text-text-primary">
              Macronutrient Breakdown
            </h3>
            <MacroDonut protein={meal.protein} carbs={meal.carbs} fat={meal.fat} />
          </div>

          {/* Key Metrics Table */}
          <div className="rounded-3xl bg-surface border border-border/50 shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border/40">
              <h3 className="text-[15px] font-black text-text-primary">
                Detailed Nutrient Analysis
              </h3>
            </div>
            {metrics.map(({ label, value, icon: Icon, color }, i) => (
              <div
                key={label}
                className={`flex items-center justify-between px-5 py-3.5 ${
                  i < metrics.length - 1 ? "border-b border-border/30" : ""
                } hover:bg-surface-2/40 transition-colors`}
              >
                <span className="flex items-center gap-2.5 text-[13.5px] font-medium text-text-secondary">
                  {Icon && <Icon size={16} className={color} />}
                  {label}
                </span>
                <span className={`tabular text-[14.5px] font-bold ${color}`}>
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
