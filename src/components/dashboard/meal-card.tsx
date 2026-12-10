"use client";

import Link from "next/link";
import { UtensilsCrossed, Flame, Clock, Leaf } from "lucide-react";
import type { Meal } from "@/types";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function getMealTag(meal: Meal): { label: string; color: string; bg: string } | null {
  const hour = new Date(meal.timestamp).getHours();
  if (meal.calories < 350) return { label: "Low Calorie", color: "#34C48D", bg: "rgba(52,196,141,0.12)" };
  if (meal.protein > 25)   return { label: "High Protein", color: "#4FA8FF", bg: "rgba(79,168,255,0.12)" };
  if (hour < 11)           return { label: "Breakfast",    color: "#F07020", bg: "rgba(240,112,32,0.12)" };
  if (hour < 16)           return { label: "Lunch",        color: "#F07020", bg: "rgba(240,112,32,0.12)" };
  if (hour < 21)           return { label: "Dinner",       color: "#9B8FF5", bg: "rgba(155,143,245,0.12)" };
  return { label: "Snack", color: "#F07020", bg: "rgba(240,112,32,0.10)" };
}

export function MealCard({ meal }: { meal: Meal }) {
  const tag = getMealTag(meal);

  return (
    <Link href={`/meal/${meal.id}`} className="group block">
      <div className="flex items-center gap-3.5 rounded-[1.25rem] bg-surface border border-border/50 p-3.5 shadow-card hover:border-orange/50 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
        {/* Food photo or placeholder */}
        <div className="h-[68px] w-[68px] shrink-0 rounded-2xl overflow-hidden bg-surface-2">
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
          {/* Tag pill */}
          {tag && (
            <span
              className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1"
              style={{ color: tag.color, backgroundColor: tag.bg }}
            >
              {tag.label}
            </span>
          )}

          {/* Name */}
          <p className="text-[15px] font-bold text-text-primary truncate leading-snug">{meal.food}</p>

          {/* Info row */}
          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
            <span className="flex items-center gap-1 text-[11.5px] font-semibold" style={{ color: "var(--accent-orange)" }}>
              <Flame size={12} />
              {meal.calories} kcal
            </span>
            <span className="flex items-center gap-1 text-[11.5px] text-text-tertiary">
              <Clock size={12} />
              {formatTime(meal.timestamp)}
            </span>
            <span className="flex items-center gap-1 text-[11.5px] text-text-tertiary">
              <Leaf size={12} className="text-carbs" />
              {meal.protein}g protein
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
