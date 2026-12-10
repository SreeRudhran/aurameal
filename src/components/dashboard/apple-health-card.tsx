"use client";

import { useState } from "react";
import Link from "next/link";
import { Flame, Footprints, ChevronRight, Activity, RefreshCw } from "lucide-react";
import { useMealStore } from "@/lib/meal-store";

export function AppleHealthCard() {
  const { user, healthData, updateHealthData } = useMealStore();
  const [refreshing, setRefreshing] = useState(false);

  const userEmail = user?.email?.toLowerCase() || null;
  const activeCalories = healthData?.activeCalories ?? 0;
  const stepCount = healthData?.stepCount ?? 0;
  const lastSynced = healthData?.lastSyncedAt
    ? new Date(healthData.lastSyncedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
    : null;

  async function handleRefresh() {
    if (!userEmail) return;
    setRefreshing(true);
    try {
      const res = await fetch(`/api/health-sync?userEmail=${encodeURIComponent(userEmail)}`);
      if (res.ok) {
        const data = await res.json();
        if (data) {
          updateHealthData({
            activeCalories: data.activeCalories || 0,
            stepCount: data.stepCount || 0,
            lastSyncedAt: data.lastSyncedAt || new Date().toISOString(),
          });
        }
      }
    } catch (e) {
      console.error("Refresh health error:", e);
    } finally {
      setTimeout(() => setRefreshing(false), 600);
    }
  }

  return (
    <div className="rounded-2xl bg-surface border border-border/50 shadow-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="h-7 w-7 flex items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
            <Activity size={14} />
          </span>
          <div>
            <p className="text-[13.5px] font-bold text-text-primary leading-none">Apple Health</p>
            <p className="text-[10.5px] text-text-tertiary mt-0.5">
              {lastSynced ? `Synced today at ${lastSynced}` : "Background Sync"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-7 w-7 flex items-center justify-center rounded-full bg-surface-2 text-text-tertiary hover:text-emerald-500 active:scale-95 transition-all"
            title="Refresh health data"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin text-emerald-500" : ""} />
          </button>
          <Link href="/profile" className="text-[11.5px] font-semibold text-emerald-500 flex items-center gap-0.5">
            Setup <ChevronRight size={12} />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {/* Active Calories Burned */}
        <div className="rounded-xl bg-surface-2 p-2.5 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-orange/15 text-orange flex items-center justify-center shrink-0">
            <Flame size={16} />
          </div>
          <div>
            <p className="tabular text-[16px] font-black text-text-primary leading-none">
              {activeCalories > 0 ? activeCalories : "--"}
              <span className="text-[11px] font-medium text-text-tertiary ml-0.5">kcal</span>
            </p>
            <p className="text-[10px] text-text-tertiary mt-0.5 font-medium">Active Burned</p>
          </div>
        </div>

        {/* Steps */}
        <div className="rounded-xl bg-surface-2 p-2.5 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Footprints size={16} />
          </div>
          <div>
            <p className="tabular text-[16px] font-black text-text-primary leading-none">
              {stepCount > 0 ? stepCount.toLocaleString("en-IN") : "--"}
            </p>
            <p className="text-[10px] text-text-tertiary mt-0.5 font-medium">Steps Today</p>
          </div>
        </div>
      </div>
    </div>
  );
}
