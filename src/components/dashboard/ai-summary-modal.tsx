"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, CheckCircle2, Lightbulb, Apple, RefreshCw, Trophy } from "lucide-react";
import type { DailySummary, DailyTotals, DailyGoals, Meal } from "@/types";

interface AISummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  meals: Meal[];
  totals: DailyTotals;
  goals: DailyGoals;
  dateLabel: string;
  dateISO: string;
  userEmail: string | null;
}

function getGradeBadgeColor(grade: string) {
  if (grade.startsWith("A")) return "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
  if (grade.startsWith("B")) return "bg-orange/15 text-orange border-orange/30";
  return "bg-amber-500/15 text-amber-500 border-amber-500/30";
}

export function AISummaryModal({
  isOpen,
  onClose,
  meals,
  totals,
  goals,
  dateLabel,
  dateISO,
  userEmail,
}: AISummaryModalProps) {
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cacheKey = userEmail ? `ai_summary_${userEmail}_${dateISO}` : null;

  async function fetchSummary(force = false) {
    if (!cacheKey) return;

    if (!force) {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          setSummary(JSON.parse(cached));
          return;
        }
      } catch {}
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/daily-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meals,
          totals,
          goals,
          dateLabel,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate report.");

      setSummary(data as DailySummary);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data));
      } catch {}
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchSummary();
    }
  }, [isOpen, dateISO]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
        {/* Backdrop click */}
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-surface border border-border p-6 shadow-2xl max-h-[88vh] overflow-y-auto z-10 space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-border/50">
            <div className="flex items-center gap-2.5">
              <span className="h-9 w-9 flex items-center justify-center rounded-2xl bg-orange/15 text-orange">
                <Sparkles size={18} />
              </span>
              <div>
                <p className="text-[16px] font-black text-text-primary leading-tight">
                  AI Nutrition Coach
                </p>
                <p className="text-[11.5px] text-text-tertiary">
                  Daily Report · {dateLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => fetchSummary(true)}
                disabled={loading}
                className="h-8 w-8 flex items-center justify-center rounded-full bg-surface-2 text-text-tertiary hover:text-orange transition-colors"
                title="Regenerate Report"
              >
                <RefreshCw size={14} className={loading ? "animate-spin text-orange" : ""} />
              </button>
              <button
                onClick={onClose}
                className="h-8 w-8 flex items-center justify-center rounded-full bg-surface-2 text-text-tertiary hover:text-text-primary transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <div className="animate-spin h-8 w-8 border-3 border-orange border-t-transparent rounded-full" />
              <p className="text-[13.5px] font-bold text-text-primary">Consulting Gemini Coach…</p>
              <p className="text-[11.5px] text-text-tertiary max-w-xs">
                Evaluating macro ratios, daily calories, and meal timing for {dateLabel.toLowerCase()}.
              </p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-danger/10 border border-danger/20 text-center space-y-3">
              <p className="text-[13px] text-danger font-medium">{error}</p>
              <button
                onClick={() => fetchSummary(true)}
                className="px-4 py-2 rounded-xl bg-surface text-text-primary text-[12px] font-bold border border-border"
              >
                Try Again
              </button>
            </div>
          ) : summary ? (
            <div className="space-y-4">
              {/* Score / Grade Banner */}
              <div className="rounded-2xl bg-surface-2 border border-border/50 p-4 flex items-center gap-4">
                <div
                  className={`h-14 w-14 rounded-2xl border flex flex-col items-center justify-center shrink-0 shadow-sm ${getGradeBadgeColor(
                    summary.grade
                  )}`}
                >
                  <Trophy size={16} className="mb-0.5" />
                  <span className="text-[17px] font-black leading-none">{summary.grade}</span>
                </div>
                <div>
                  <p className="text-[14px] font-bold text-text-primary leading-snug">
                    {summary.headline}
                  </p>
                  <p className="text-[11px] text-text-tertiary mt-1">
                    {totals.calories} kcal consumed · {Math.max(0, goals.calories - totals.calories)} kcal remaining
                  </p>
                </div>
              </div>

              {/* What went well */}
              <div className="space-y-2">
                <p className="text-[12px] font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  Highlights
                </p>
                <div className="space-y-1.5">
                  {summary.highlights.map((highlight, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-surface-2/60 border border-border/40 p-2.5 text-[12.5px] text-text-primary flex items-start gap-2"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 mt-2" />
                      <span className="leading-relaxed">{highlight}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actionable improvements */}
              <div className="space-y-2">
                <p className="text-[12px] font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <Lightbulb size={13} className="text-orange" />
                  Tips for Tomorrow
                </p>
                <div className="space-y-1.5">
                  {summary.improvements.map((tip, i) => (
                    <div
                      key={i}
                      className="rounded-xl bg-surface-2/60 border border-border/40 p-2.5 text-[12.5px] text-text-primary flex items-start gap-2"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-orange shrink-0 mt-2" />
                      <span className="leading-relaxed">{tip}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Macro Analysis */}
              <div className="rounded-2xl bg-surface-2 p-3 border border-border/40 text-[12.5px] text-text-secondary leading-relaxed">
                <span className="font-bold text-text-primary">Macro Evaluation: </span>
                {summary.macroAdvice}
              </div>

              {/* Suggested Snack */}
              {summary.suggestedSnack && (
                <div className="rounded-2xl bg-orange/10 border border-orange/25 p-3 flex items-start gap-2.5">
                  <Apple size={16} className="text-orange shrink-0 mt-0.5" />
                  <div className="text-[12px]">
                    <span className="font-bold text-orange">Coach Recommendation: </span>
                    <span className="text-text-primary">{summary.suggestedSnack}</span>
                  </div>
                </div>
              )}

              {/* Got It Button */}
              <button
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-orange text-white text-[13px] font-bold active:scale-95 transition-all shadow-md"
              >
                Got It
              </button>
            </div>
          ) : null}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
