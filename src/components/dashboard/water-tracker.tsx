"use client";

import { useState } from "react";
import { Droplet, Plus, RefreshCw } from "lucide-react";
import { useMealStore } from "@/lib/meal-store";
import { cn } from "@/lib/utils";

export function WaterTracker() {
  const { totals, goals, addWater, resetWater } = useMealStore();
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customAmount, setCustomAmount] = useState("");

  const currentLiters = (totals.water / 1000).toFixed(1);
  const goalLiters = (goals.water / 1000).toFixed(1);
  const progress = Math.min(totals.water / goals.water, 1);

  const handleCustomAdd = () => {
    const val = parseInt(customAmount, 10);
    if (!isNaN(val) && val > 0) {
      addWater(val);
      setCustomAmount("");
      setShowCustomInput(false);
    }
  };

  return (
    <div className="rounded-card bg-surface shadow-card border border-border/60 p-4 flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ backgroundColor: "color-mix(in srgb, var(--accent-water) 16%, transparent)" }}
        >
          <Droplet size={16} style={{ color: "var(--accent-water)" }} strokeWidth={2.2} />
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-text-tertiary">of {goalLiters}L</span>
          {totals.water > 0 && (
            <button
              onClick={resetWater}
              className="text-text-tertiary hover:text-text-secondary transition-colors p-1"
              title="Reset today's water"
            >
              <RefreshCw size={12} />
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="tabular text-[20px] font-bold leading-none text-text-primary truncate">
          {currentLiters}
          <span className="text-[13px] font-medium text-text-secondary ml-1">L</span>
        </p>
        <p className="text-[12px] text-text-secondary mt-1 truncate">Water intake</p>
      </div>

      {/* Thin Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-700")}
          style={{ width: `${progress * 100}%`, backgroundColor: "var(--accent-water)" }}
        />
      </div>

      {/* Quick Water Logging Buttons */}
      <div className="pt-1 flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => addWater(250)}
          className="flex-1 py-1.5 px-2 rounded-lg bg-surface-2 hover:bg-surface-glass text-text-primary text-[11px] font-semibold border border-border/40 transition-all active:scale-95 flex items-center justify-center gap-0.5"
        >
          <Plus size={11} className="text-water" />
          <span>250ml</span>
        </button>
        <button
          onClick={() => addWater(500)}
          className="flex-1 py-1.5 px-2 rounded-lg bg-surface-2 hover:bg-surface-glass text-text-primary text-[11px] font-semibold border border-border/40 transition-all active:scale-95 flex items-center justify-center gap-0.5"
        >
          <Plus size={11} className="text-water" />
          <span>500ml</span>
        </button>
        <button
          onClick={() => setShowCustomInput(!showCustomInput)}
          className="py-1.5 px-2 rounded-lg bg-surface-2 hover:bg-surface-glass text-text-secondary text-[11px] font-semibold border border-border/40 transition-all active:scale-95"
        >
          Custom
        </button>
      </div>

      {/* Custom Water Input Drawer */}
      {showCustomInput && (
        <div className="pt-2 flex items-center gap-1.5 animate-in fade-in duration-150">
          <input
            type="number"
            inputMode="numeric"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            placeholder="ml (e.g. 350)"
            className="flex-1 rounded-control bg-surface-2 px-2.5 py-1.5 text-[12px] text-text-primary placeholder:text-text-tertiary focus:outline-none border border-border"
          />
          <button
            onClick={handleCustomAdd}
            disabled={!customAmount.trim()}
            className="py-1.5 px-3 rounded-control bg-water text-white text-[11px] font-semibold disabled:opacity-50"
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}
