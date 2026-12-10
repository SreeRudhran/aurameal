"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Plus, Check, Flame } from "lucide-react";
import { useMealStore } from "@/lib/meal-store";
import type { Meal } from "@/types";

export function QuickFavorites() {
  const { favorites, relogMeal } = useMealStore();
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [loggedId, setLoggedId] = useState<string | null>(null);

  if (favorites.length === 0) return null;

  async function handleRelog(meal: Meal) {
    setLoggingId(meal.id);
    await relogMeal(meal);
    setLoggingId(null);
    setLoggedId(meal.id);
    setTimeout(() => setLoggedId(null), 1500);
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 px-1">
        <p className="text-[13px] font-bold text-text-primary flex items-center gap-1.5">
          <Heart size={14} className="text-red-500 fill-red-500" />
          Quick Add Favorites
        </p>
        <span className="text-[11px] font-semibold text-text-tertiary">1-tap re-log</span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto scrollbar-none pb-1">
        {favorites.map((meal) => {
          const isLogging = loggingId === meal.id;
          const isJustLogged = loggedId === meal.id;

          return (
            <motion.div
              key={meal.id}
              whileTap={{ scale: 0.97 }}
              className="shrink-0 rounded-2xl bg-surface border border-border/50 p-3 shadow-card flex flex-col justify-between w-[150px] relative overflow-hidden"
            >
              <div>
                <p className="text-[13px] font-bold text-text-primary truncate mb-1">
                  {meal.food}
                </p>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-text-tertiary">
                  <span className="text-orange flex items-center gap-0.5">
                    <Flame size={10} />
                    {meal.calories} kcal
                  </span>
                  {meal.protein > 0 && <span>{meal.protein}g P</span>}
                </div>
              </div>

              <button
                disabled={isLogging}
                onClick={() => handleRelog(meal)}
                className={`mt-2.5 w-full py-1.5 rounded-xl text-[11.5px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 ${
                  isJustLogged
                    ? "bg-emerald-500 text-white"
                    : "bg-orange/10 text-orange border border-orange/20 hover:bg-orange/20"
                }`}
              >
                {isJustLogged ? (
                  <>
                    <Check size={12} strokeWidth={3} />
                    Logged!
                  </>
                ) : isLogging ? (
                  "Logging…"
                ) : (
                  <>
                    <Plus size={12} strokeWidth={2.5} />
                    Log Today
                  </>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
