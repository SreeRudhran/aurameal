"use client";

import { motion } from "framer-motion";

interface MacroRingsProps {
  calories: { consumed: number; goal: number };
  protein:  { value: number; goal: number };
  carbs:    { value: number; goal: number };
  size?: number;
}

export function MacroRings({ calories, protein, carbs, size = 240 }: MacroRingsProps) {
  const rings = [
    {
      label: "Calories",
      value: calories.consumed,
      goal:  calories.goal,
      color: "var(--accent-orange)",
      track: "var(--surface-2)",
      radius: size / 2 - 12,
      stroke: 13,
    },
    {
      label: "Protein",
      value: protein.value,
      goal:  protein.goal,
      color: "var(--accent-protein)",
      track: "var(--surface-2)",
      radius: size / 2 - 32,
      stroke: 13,
    },
    {
      label: "Carbs",
      value: carbs.value,
      goal:  carbs.goal,
      color: "var(--accent-carbs)",
      track: "var(--surface-2)",
      radius: size / 2 - 52,
      stroke: 13,
    },
  ];

  const remaining = Math.max(0, calories.goal - calories.consumed);
  const pctCalories = Math.min(calories.consumed / (calories.goal || 1), 1);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {rings.map((ring) => {
          const circumference = 2 * Math.PI * ring.radius;
          const pct = Math.min(ring.value / (ring.goal || 1), 1);
          return (
            <g key={ring.label}>
              {/* Track */}
              <circle
                cx={size / 2} cy={size / 2} r={ring.radius}
                fill="none" stroke={ring.track} strokeWidth={ring.stroke}
              />
              {/* Progress */}
              <motion.circle
                cx={size / 2} cy={size / 2} r={ring.radius}
                fill="none" stroke={ring.color} strokeWidth={ring.stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: circumference * (1 - pct) }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
              />
            </g>
          );
        })}
      </svg>

      {/* Center label */}
      <div className="absolute flex flex-col items-center justify-center text-center select-none max-w-[120px]">
        <motion.span
          className="tabular text-[34px] font-black leading-none tracking-tight"
          style={{ color: "var(--text-primary)" }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          {calories.consumed}
        </motion.span>
        <span className="text-[11px] font-bold mt-1" style={{ color: "var(--accent-orange)" }}>
          of {calories.goal} kcal
        </span>
        <span className="text-[10.5px] font-semibold mt-0.5 text-text-tertiary">
          {pctCalories >= 1 ? "Goal reached 🎉" : `${remaining} remaining`}
        </span>
      </div>
    </div>
  );
}

