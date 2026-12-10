import type { DailyGoals, DailyTotals, Meal, WeightEntry } from "@/types";

/**
 * MOCK DATA — Phase 1 only.
 *
 * The dashboard needs something believable to render while we build the
 * layout. In Phase 3 this file's exports get replaced by real reads from
 * Google Sheets (see src/lib/sheets.ts, added later). Nothing here should
 * be imported once that lands.
 */

export const DAILY_GOALS: DailyGoals = {
  calories: 2200,
  protein: 140,
  carbs: 240,
  fat: 70,
  fiber: 30,
  water: 3000,
};

export const TODAY_TOTALS: DailyTotals = {
  calories: 1540,
  protein: 98,
  carbs: 172,
  fat: 48,
  fiber: 21,
  sugar: 34,
  water: 1800,
};

export const TODAY_MEALS: Meal[] = [
  {
    id: "m1",
    timestamp: new Date(new Date().setHours(8, 15)).toISOString(),
    food: "Masala Dosa with Sambar",
    calories: 420,
    protein: 12,
    carbs: 58,
    fat: 16,
    fiber: 6,
    sugar: 4,
    confidence: 88,
    notes: "Great start — balanced carbs and a good fiber hit.",
  },
  {
    id: "m2",
    timestamp: new Date(new Date().setHours(13, 5)).toISOString(),
    food: "Chicken Biryani",
    calories: 640,
    protein: 34,
    carbs: 78,
    fat: 22,
    fiber: 3,
    sugar: 5,
    confidence: 81,
    notes: "High energy meal. Pair dinner with more vegetables.",
  },
  {
    id: "m3",
    timestamp: new Date(new Date().setHours(17, 30)).toISOString(),
    food: "Filter Coffee",
    calories: 80,
    protein: 2,
    carbs: 10,
    fat: 3,
    fiber: 0,
    sugar: 9,
    confidence: 92,
    notes: "Small sugar bump — nothing to worry about.",
  },
  {
    id: "m4",
    timestamp: new Date(new Date().setHours(20, 45)).toISOString(),
    food: "Egg Fried Rice",
    calories: 400,
    protein: 18,
    carbs: 46,
    fat: 14,
    fiber: 2,
    sugar: 3,
    confidence: 76,
    notes: "Solid protein for dinner. Slightly high oil.",
  },
];

export const WEIGHT_HISTORY: WeightEntry[] = [
  { id: "w1", date: "2026-07-15", weightKg: 78.4, bmi: 25.6 },
  { id: "w2", date: "2026-07-22", weightKg: 77.9, bmi: 25.4 },
  { id: "w3", date: "2026-07-29", weightKg: 77.5, bmi: 25.3 },
  { id: "w4", date: "2026-08-05", weightKg: 76.8, bmi: 25.0 },
];

export const AI_TIP_OF_THE_DAY =
  "You're at 70% of your protein goal with dinner still ahead — eggs, paneer, or curd would close the gap nicely.";
