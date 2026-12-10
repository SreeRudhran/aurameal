/**
 * Shared type definitions for AI Food Tracker.
 * Keeping these in one place means the Gemini integration (Phase 2),
 * Google Sheets layer (Phase 3), and every UI component all agree on
 * the exact same shape of a "meal" or "weight entry".
 */

/** Nutrition estimate returned by Gemini for a single meal. */
export interface NutritionEstimate {
  food: string;
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
  fiber: number; // grams
  sugar: number; // grams
  confidence: number; // 0-100
  notes: string;
}

/** A meal as stored in the "Meals" Google Sheet / shown in the UI. */
export interface Meal extends NutritionEstimate {
  id: string;
  timestamp: string; // ISO 8601
  imageUrl?: string;
  isFavorite?: boolean;
}

/** A single manual weight log entry. */
export interface WeightEntry {
  id: string;
  date: string; // ISO 8601 (date only)
  weightKg: number;
  bmi?: number;
}

/** Aggregated totals for a single day, used by the dashboard rings/cards. */
export interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  water: number; // ml
}

/** User-configurable daily targets that drive progress rings + "remaining" math. */
export interface DailyGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  water: number; // ml
}

/** Apple Health sync metrics */
export interface HealthData {
  activeCalories: number;
  stepCount: number;
  lastSyncedAt: string; // ISO 8601
}

/** AI Daily Nutritional Coaching Summary */
export interface DailySummary {
  grade: string;
  headline: string;
  highlights: string[];
  improvements: string[];
  macroAdvice: string;
  suggestedSnack?: string;
  generatedAt?: string;
}

