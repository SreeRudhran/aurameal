import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  goal?: string;
  icon: LucideIcon;
  color: string; // CSS var, e.g. "var(--accent-protein)"
  progress?: number; // 0-1, renders a thin bar if provided
}

export function StatCard({ label, value, unit, goal, icon: Icon, color, progress }: StatCardProps) {
  return (
    <div className="rounded-card bg-surface shadow-card border border-border/60 p-4 flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full"
          style={{ backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)` }}
        >
          <Icon size={16} style={{ color }} strokeWidth={2.2} />
        </span>
        {goal && <span className="text-[11px] text-text-tertiary">of {goal}</span>}
      </div>
      <div>
        <p className="tabular text-[20px] font-bold leading-none text-text-primary truncate">
          {value}
          {unit && <span className="text-[13px] font-medium text-text-secondary ml-1">{unit}</span>}
        </p>
        <p className="text-[12px] text-text-secondary mt-1 truncate">{label}</p>
      </div>
      {typeof progress === "number" && (
        <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-700")}
            style={{ width: `${Math.min(progress, 1) * 100}%`, backgroundColor: color }}
          />
        </div>
      )}
    </div>
  );
}
