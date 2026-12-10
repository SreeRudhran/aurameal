"use client";

import Link from "next/link";
import { Camera, Scale, Droplet } from "lucide-react";
import { useMealStore } from "@/lib/meal-store";

export function QuickActions() {
  const { addWater } = useMealStore();

  return (
    <div className="grid grid-cols-3 gap-2.5">
      <Link
        href="/log"
        className="flex flex-col items-center justify-center gap-2 rounded-card p-3 text-text-on-accent shadow-card active:scale-[0.98] transition-transform text-center"
        style={{ backgroundColor: "var(--accent-calories)" }}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
          <Camera size={16} />
        </span>
        <span className="text-[12.5px] font-semibold leading-tight">
          Log Meal
        </span>
      </Link>

      <button
        onClick={() => addWater(250)}
        className="flex flex-col items-center justify-center gap-2 rounded-card p-3 text-text-primary bg-surface shadow-card border border-border/60 active:scale-[0.98] transition-transform text-center"
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ backgroundColor: "color-mix(in srgb, var(--accent-water) 16%, transparent)" }}
        >
          <Droplet size={16} style={{ color: "var(--accent-water)" }} />
        </span>
        <span className="text-[12.5px] font-semibold leading-tight">
          + 250ml Water
        </span>
      </button>

      <Link
        href="/weight"
        className="flex flex-col items-center justify-center gap-2 rounded-card p-3 text-text-primary bg-surface shadow-card border border-border/60 active:scale-[0.98] transition-transform text-center"
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ backgroundColor: "color-mix(in srgb, var(--accent-protein) 16%, transparent)" }}
        >
          <Scale size={16} style={{ color: "var(--accent-protein)" }} />
        </span>
        <span className="text-[12.5px] font-semibold leading-tight">
          Log Weight
        </span>
      </Link>
    </div>
  );
}
