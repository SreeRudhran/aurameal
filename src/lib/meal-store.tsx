"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Meal, DailyTotals, DailyGoals, WeightEntry, HealthData } from "@/types";
import { DAILY_GOALS } from "@/lib/mock-data";
import { createClient } from "@/utils/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

interface MealStoreValue {
  user: SupabaseUser | null;
  meals: Meal[];
  todayMeals: Meal[];
  totals: DailyTotals;
  loggingStreak: number;

  getMealsForDate: (dateISO: string) => Meal[];
  getTotalsForDate: (dateISO: string) => DailyTotals;
  
  // Customizable Goals
  goals: DailyGoals;
  updateGoals: (patch: Partial<DailyGoals>) => void;

  // Favorites & Quick Re-logging
  favorites: Meal[];
  toggleFavorite: (id: string) => void;
  relogMeal: (meal: Meal) => Promise<void>;

  addMeal: (meal: Meal) => void;
  removeMeal: (id: string) => void;
  updateMeal: (id: string, patch: Partial<Meal>) => void;
  getMealById: (id: string) => Meal | undefined;

  // Water tracking
  waterIntake: number;
  addWater: (ml: number) => void;
  resetWater: () => void;

  // Weight tracking
  weightEntries: WeightEntry[];
  latestWeightEntry: WeightEntry;
  addWeightEntry: (weightKg: number) => Promise<void>;
  
  targetWeight: number | null;
  updateTargetWeight: (kg: number) => void;

  // Height (stored, not logged — for BMI only)
  heightCm: number;
  updateHeight: (cm: number) => void;

  // Apple Health Integration
  healthData: HealthData | null;
  updateHealthData: (patch: Partial<HealthData>) => void;
}

const MealStoreContext = createContext<MealStoreValue | null>(null);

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

function isToday(dateString: string) {
  return getLocalDateString(dateString) === getLocalDateString(new Date().toISOString());
}

function getTodayKey(userEmail: string) {
  const dateStr = getLocalDateString(new Date().toISOString());
  return `water_intake_${userEmail}_${dateStr}`;
}

const DEFAULT_HEIGHT_CM = 170;

export function MealStoreProvider({ children }: { children: ReactNode }) {
  const supabase = createClient();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [waterIntake, setWaterIntake] = useState<number>(0);
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>([]);
  const [heightCm, setHeightCm] = useState<number>(DEFAULT_HEIGHT_CM);

  const [goals, setGoals] = useState<DailyGoals>(DAILY_GOALS);
  const [targetWeight, setTargetWeight] = useState<number | null>(null);

  // Active user identifier for strict data isolation
  const userEmail = user?.email?.toLowerCase() || null;
  const userId    = user?.id;

  // 1. Listen to Supabase auth user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  // 2. Whenever user changes, reload account-isolated data
  useEffect(() => {
    // If not authenticated, reset to empty private state (no data leak to guests!)
    if (!userEmail || !userId) {
      setMeals([]);
      setWeightEntries([]);
      setWaterIntake(0);
      setHeightCm(DEFAULT_HEIGHT_CM);
      return;
    }

    // Water (isolated by logged-in user email)
    try {
      const storedWater = localStorage.getItem(getTodayKey(userEmail));
      setWaterIntake(storedWater !== null ? Number(storedWater) || 0 : 0);
    } catch {
      setWaterIntake(0);
    }

    // Height (isolated by logged-in user email)
    try {
      const storedHeight = localStorage.getItem(`user_height_${userEmail}`);
      setHeightCm(storedHeight ? Number(storedHeight) || DEFAULT_HEIGHT_CM : DEFAULT_HEIGHT_CM);
    } catch {
      setHeightCm(DEFAULT_HEIGHT_CM);
    }

    // Goals (isolated by logged-in user email)
    try {
      const storedGoals = localStorage.getItem(`user_goals_${userEmail}`);
      if (storedGoals) {
        setGoals({ ...DAILY_GOALS, ...JSON.parse(storedGoals) });
      } else {
        setGoals(DAILY_GOALS);
      }
    } catch {
      setGoals(DAILY_GOALS);
    }

    // Target Weight (isolated by logged-in user email)
    try {
      const storedTargetWeight = localStorage.getItem(`target_weight_${userEmail}`);
      setTargetWeight(storedTargetWeight ? Number(storedTargetWeight) : null);
    } catch {
      setTargetWeight(null);
    }

    // Weight history (fetch exclusively from user's Supabase DB or API)
    (async () => {
      try {
        const { data: dbWeight } = await supabase
          .from("weight_entries")
          .select("*")
          .order("date", { ascending: true });

        if (dbWeight && dbWeight.length > 0) {
          const mappedWeight: WeightEntry[] = dbWeight.map((w: any) => ({
            id: w.id,
            date: w.date,
            weightKg: Number(w.weight_kg),
            bmi: w.bmi ? Number(w.bmi) : undefined,
          }));
          setWeightEntries(mappedWeight);
          return;
        }
      } catch {}

      // Fallback: Google Sheets API for this user
      try {
        const response = await fetch(`/api/weight?userEmail=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const fetchedWeight = await response.json();
          if (Array.isArray(fetchedWeight)) {
            setWeightEntries(fetchedWeight);
            return;
          }
        }
      } catch {}

      try {
        const storedWeight = localStorage.getItem(`weight_entries_${userEmail}`);
        if (storedWeight) {
          const parsed = JSON.parse(storedWeight);
          if (Array.isArray(parsed)) setWeightEntries(parsed);
        } else {
          setWeightEntries([]);
        }
      } catch {
        setWeightEntries([]);
      }
    })();

    // Meals (fetch exclusively from user's Supabase DB with RLS or user sheet tab)
    (async () => {
      let deletedIds: string[] = [];
      try {
        const storedDeleted = localStorage.getItem(`deleted_meals_${userEmail}`);
        if (storedDeleted) deletedIds = JSON.parse(storedDeleted);
      } catch {}

      try {
        const { data: dbMeals } = await supabase
          .from("meals")
          .select("*")
          .order("created_at", { ascending: true });

        if (dbMeals && dbMeals.length > 0) {
          const mappedMeals: Meal[] = dbMeals
            .filter((m: any) => !deletedIds.includes(m.id))
            .map((m: any) => ({
              id: m.id,
              timestamp: m.created_at || m.timestamp || new Date().toISOString(),
              food: m.food || m.description || "",
              calories: Number(m.calories) || 0,
              protein: Number(m.protein) || 0,
              carbs: Number(m.carbs) || 0,
              fat: Number(m.fat) || 0,
              fiber: Number(m.fiber) || 0,
              sugar: Number(m.sugar) || 0,
              confidence: m.confidence != null ? Number(m.confidence) : 100,
              notes: m.notes || "",
              imageUrl: m.image_url || undefined,
            }));
          setMeals(mappedMeals);
          return;
        }
      } catch {}

      // Fallback: Google Sheets API per user tab
      try {
        const response = await fetch(`/api/meals?userEmail=${encodeURIComponent(userEmail)}`);
        if (response.ok) {
          const fetchedMeals = await response.json();
          if (Array.isArray(fetchedMeals)) {
            const filtered = fetchedMeals.filter((m: Meal) => m.id && !deletedIds.includes(m.id));
            setMeals(filtered);
            return;
          }
        }
      } catch (error) {
        console.error("Error fetching meals:", error);
      }

      try {
        const localMeals = localStorage.getItem(`meals_${userEmail}`);
        if (localMeals) {
          const parsed = JSON.parse(localMeals);
          if (Array.isArray(parsed)) {
            setMeals(parsed.filter((m: Meal) => !deletedIds.includes(m.id)));
          }
        }
      } catch {}
    })();
  }, [userEmail, userId, supabase]);

  // ── Water ──
  const addWater = (ml: number) => {
    if (!userEmail) return;
    setWaterIntake((prev) => {
      const updated = prev + ml;
      try { localStorage.setItem(getTodayKey(userEmail), String(updated)); } catch {}
      return updated;
    });
  };

  const resetWater = () => {
    if (!userEmail) return;
    setWaterIntake(0);
    try { localStorage.setItem(getTodayKey(userEmail), "0"); } catch {}
  };

  // ── Height ──
  const updateHeight = (cm: number) => {
    if (!userEmail) return;
    setHeightCm(cm);
    try { localStorage.setItem(`user_height_${userEmail}`, String(cm)); } catch {}
  };

  // ── Goals ──
  const updateGoals = (patch: Partial<DailyGoals>) => {
    if (!userEmail) return;
    setGoals((prev) => {
      const updated = { ...prev, ...patch };
      try { localStorage.setItem(`user_goals_${userEmail}`, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  // ── Target Weight ──
  const updateTargetWeight = (kg: number) => {
    if (!userEmail) return;
    setTargetWeight(kg);
    try { localStorage.setItem(`target_weight_${userEmail}`, String(kg)); } catch {}
  };

  // ── Weight ──
  const addWeightEntry = async (weightKg: number) => {
    if (!userEmail || !userId) return;
    const todayStr = new Date().toISOString().split("T")[0];
    const h = heightCm / 100;
    const bmi = h > 0 ? +(weightKg / (h * h)).toFixed(1) : undefined;

    const newEntry: WeightEntry = {
      id: crypto.randomUUID(),
      date: todayStr,
      weightKg,
      bmi,
    };

    setWeightEntries((prev) => {
      const updated = [...prev, newEntry];
      try { localStorage.setItem(`weight_entries_${userEmail}`, JSON.stringify(updated)); } catch {}
      return updated;
    });

    try {
      await supabase.from("weight_entries").insert([
        {
          user_id: userId,
          date: todayStr,
          weight_kg: weightKg,
          bmi,
        },
      ]);
    } catch {}

    try {
      await fetch("/api/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newEntry, userEmail }),
      });
    } catch {}
  };

  // ── Meals ──
  const addMeal = async (meal: Meal) => {
    if (!userEmail || !userId) return;
    const mealWithUser = { ...meal, userEmail };
    setMeals((prev) => {
      const updated = [...prev, mealWithUser];
      try { localStorage.setItem(`meals_${userEmail}`, JSON.stringify(updated)); } catch {}
      return updated;
    });

    try {
      await supabase.from("meals").insert([
        {
          user_id: userId,
          description: meal.food,
          food: meal.food,
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs,
          fat: meal.fat,
          fiber: meal.fiber || 0,
          sugar: meal.sugar || 0,
          notes: meal.notes || "",
          image_url: meal.imageUrl || null,
        },
      ]);
    } catch {}
  };

  const removeMeal = async (id: string) => {
    if (!userEmail) return;

    // 1. Add to tombstone list in localStorage to prevent resurrections
    try {
      const storedDeleted = localStorage.getItem(`deleted_meals_${userEmail}`);
      const deletedIds: string[] = storedDeleted ? JSON.parse(storedDeleted) : [];
      if (!deletedIds.includes(id)) {
        deletedIds.push(id);
        localStorage.setItem(`deleted_meals_${userEmail}`, JSON.stringify(deletedIds));
      }
    } catch {}

    // 2. Update state & localStorage
    setMeals((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      try { localStorage.setItem(`meals_${userEmail}`, JSON.stringify(updated)); } catch {}
      return updated;
    });

    // 3. Delete from Supabase (if logged in via Supabase)
    if (userId) {
      try {
        await supabase.from("meals").delete().eq("id", id).eq("user_id", userId);
      } catch {}
    }

    // 4. Delete from Google Sheets API
    try {
      await fetch(`/api/meals?id=${encodeURIComponent(id)}&userEmail=${encodeURIComponent(userEmail)}`, {
        method: "DELETE",
      });
    } catch {}
  };

  const updateMeal = (id: string, patch: Partial<Meal>) => {
    if (!userEmail) return;
    setMeals((prev) => {
      const updated = prev.map((m) => (m.id === id ? { ...m, ...patch } : m));
      try { localStorage.setItem(`meals_${userEmail}`, JSON.stringify(updated)); } catch {}
      return updated;
    });
  };

  const getMealById = (id: string) => meals.find((m) => m.id === id);

  const todayMeals = useMemo(
    () =>
      meals
        .filter((m) => m.timestamp && isToday(m.timestamp))
        .sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp)),
    [meals]
  );

  const totals: DailyTotals = useMemo(
    () =>
      todayMeals.reduce(
        (acc, m) => ({
          calories: acc.calories + (m.calories || 0),
          protein:  acc.protein  + (m.protein  || 0),
          carbs:    acc.carbs    + (m.carbs    || 0),
          fat:      acc.fat      + (m.fat      || 0),
          fiber:    acc.fiber    + (m.fiber    || 0),
          sugar:    acc.sugar    + (m.sugar    || 0),
          water:    waterIntake,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, water: waterIntake }
      ),
    [todayMeals, waterIntake]
  );

  const getMealsForDate = (dateISO: string) => {
    return meals
      .filter((m) => m.timestamp && getLocalDateString(m.timestamp) === dateISO)
      .sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp));
  };

  const getTotalsForDate = (dateISO: string) => {
    const dayMeals = getMealsForDate(dateISO);
    const isDateToday = isToday(dateISO);
    return dayMeals.reduce(
      (acc, m) => ({
        calories: acc.calories + (m.calories || 0),
        protein:  acc.protein  + (m.protein  || 0),
        carbs:    acc.carbs    + (m.carbs    || 0),
        fat:      acc.fat      + (m.fat      || 0),
        fiber:    acc.fiber    + (m.fiber    || 0),
        sugar:    acc.sugar    + (m.sugar    || 0),
        water:    isDateToday ? waterIntake : 0,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, water: isDateToday ? waterIntake : 0 }
    );
  };

  const loggingStreak = useMemo(() => {
    if (meals.length === 0) return 0;

    const datesWithMeals = new Set(
      meals
        .filter((m) => m.timestamp)
        .map((m) => getLocalDateString(m.timestamp))
    );

    let streak = 0;
    const checkDate = new Date();
    let checkStr = getLocalDateString(checkDate.toISOString());

    // If today has no meals logged yet, check starting from yesterday so streak doesn't reset early in the morning
    if (!datesWithMeals.has(checkStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = getLocalDateString(checkDate.toISOString());
    }

    while (datesWithMeals.has(checkStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = getLocalDateString(checkDate.toISOString());
    }

    return streak;
  }, [meals]);

  const [favoriteMealIds, setFavoriteMealIds] = useState<string[]>([]);

  // Load favorites from localStorage
  useEffect(() => {
    if (!userEmail) {
      setFavoriteMealIds([]);
      return;
    }
    try {
      const storedFavs = localStorage.getItem(`favorite_meals_${userEmail}`);
      if (storedFavs) setFavoriteMealIds(JSON.parse(storedFavs));
    } catch {
      setFavoriteMealIds([]);
    }
  }, [userEmail]);

  const toggleFavorite = (id: string) => {
    if (!userEmail) return;
    setFavoriteMealIds((prev) => {
      const updated = prev.includes(id) ? prev.filter((favId) => favId !== id) : [...prev, id];
      try {
        localStorage.setItem(`favorite_meals_${userEmail}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    setMeals((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isFavorite: !m.isFavorite } : m))
    );
  };

  const favorites = useMemo(() => {
    const favSet = new Set(favoriteMealIds);
    const seenNames = new Set<string>();
    const result: Meal[] = [];

    for (let i = meals.length - 1; i >= 0; i--) {
      const m = meals[i];
      if (m && (favSet.has(m.id) || m.isFavorite)) {
        const key = `${m.food.toLowerCase().trim()}_${m.calories}`;
        if (!seenNames.has(key)) {
          seenNames.add(key);
          result.push({ ...m, isFavorite: true });
        }
      }
    }
    return result;
  }, [meals, favoriteMealIds]);

  const relogMeal = async (mealToRelog: Meal) => {
    if (!userEmail || !userId) return;
    const now = new Date();
    const newMeal: Meal = {
      ...mealToRelog,
      id: crypto.randomUUID(),
      timestamp: now.toISOString(),
    };
    addMeal(newMeal);
    try {
      await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: newMeal.id,
          timestamp: now.toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).replace(" ", "T"),
          foodName: newMeal.food,
          calories: newMeal.calories,
          protein: newMeal.protein,
          carbs: newMeal.carbs,
          fat: newMeal.fat,
          fiber: newMeal.fiber || 0,
          sugar: newMeal.sugar || 0,
          notes: newMeal.notes || "",
          userEmail,
        }),
      });
    } catch {}
  };

  const [healthData, setHealthData] = useState<HealthData | null>(null);

  // Load Apple Health data from localStorage & fetch server updates
  useEffect(() => {
    if (!userEmail) {
      setHealthData(null);
      return;
    }
    try {
      const stored = localStorage.getItem(`health_data_${userEmail}`);
      if (stored) setHealthData(JSON.parse(stored));
    } catch {}

    // Fetch latest synced Health data from Vercel API
    (async () => {
      try {
        const res = await fetch(`/api/health-sync?userEmail=${encodeURIComponent(userEmail)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && (data.activeCalories > 0 || data.stepCount > 0)) {
            const record: HealthData = {
              activeCalories: data.activeCalories || 0,
              stepCount: data.stepCount || 0,
              lastSyncedAt: data.lastSyncedAt || new Date().toISOString(),
            };
            setHealthData(record);
            try {
              localStorage.setItem(`health_data_${userEmail}`, JSON.stringify(record));
            } catch {}
          }
        }
      } catch {}
    })();
  }, [userEmail]);

  const updateHealthData = (patch: Partial<HealthData>) => {
    if (!userEmail) return;
    setHealthData((prev) => {
      const updated: HealthData = {
        activeCalories: patch.activeCalories ?? prev?.activeCalories ?? 0,
        stepCount: patch.stepCount ?? prev?.stepCount ?? 0,
        lastSyncedAt: patch.lastSyncedAt ?? new Date().toISOString(),
      };
      try {
        localStorage.setItem(`health_data_${userEmail}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const latestWeightEntry = useMemo(
    () =>
      weightEntries.length > 0
        ? weightEntries[weightEntries.length - 1]
        : { id: "default", date: new Date().toISOString().split("T")[0], weightKg: 0, bmi: undefined },
    [weightEntries]
  );

  return (
    <MealStoreContext.Provider
      value={{
        user, meals, todayMeals, totals, goals, updateGoals,
        loggingStreak, getMealsForDate, getTotalsForDate,
        favorites, toggleFavorite, relogMeal,
        addMeal, removeMeal, updateMeal, getMealById,
        waterIntake, addWater, resetWater,
        weightEntries, latestWeightEntry, addWeightEntry,
        targetWeight, updateTargetWeight,
        heightCm, updateHeight,
        healthData, updateHealthData,
      }}
    >
      {children}
    </MealStoreContext.Provider>
  );
}

export function useMealStore() {
  const ctx = useContext(MealStoreContext);
  if (!ctx) throw new Error("useMealStore must be used within a MealStoreProvider");
  return ctx;
}