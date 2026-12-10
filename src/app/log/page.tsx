"use client";

import { useRef, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera, Upload, Type, ArrowLeft, Check, AlertCircle,
  ChevronDown, Plus, Minus, QrCode, Sparkles, Image as ImageIcon,
  Flame, Beef, Wheat, Droplet, ArrowRight, X, Heart
} from "lucide-react";
import { compressImage } from "@/lib/image";
import { useMealStore } from "@/lib/meal-store";
import { QuickFavorites } from "@/components/dashboard/quick-favorites";
import type { Meal, NutritionEstimate } from "@/types";

/* ─────────────────── Types & Constants ─────────────────── */
type Stage = "capture" | "analyzing" | "result" | "saved";
type CaptureTab = "text" | "photo" | "barcode" | "manual";

const MEAL_CATEGORIES = [
  { id: "Breakfast", emoji: "☀️" },
  { id: "Lunch",     emoji: "🍱" },
  { id: "Dinner",    emoji: "🌙" },
  { id: "Snack",     emoji: "🍎" },
] as const;

const SERVING_UNITS = ["Plate", "Bowl", "Cup", "Gram", "Piece", "Slice", "Serving"];

const SAMPLE_TEXT_PROMPTS = [
  "2 scrambled eggs with toast and avocado",
  "Grilled chicken salad with olive oil",
  "Oatmeal with blueberries, walnuts & honey",
  "2 idlis with sambar and coconut chutney",
];

const SAMPLE_BARCODES = [
  { label: "Coca-Cola", code: "5449000000996" },
  { label: "Nutella", code: "3017620422003" },
  { label: "Oreo Cookies", code: "7622210449283" },
];

function calorieLabel(cal: number) {
  if (cal < 200) return "Light";
  if (cal < 500) return "Moderate";
  if (cal < 800) return "High";
  return "Very High";
}

export default function LogMealPage() {
  const router = useRouter();
  const { addMeal, user } = useMealStore();
  const userEmail = user?.email || "";

  const [activeTab, setActiveTab] = useState<CaptureTab>("text");
  const [stage, setStage] = useState<Stage>("capture");
  const [error, setError] = useState<string | null>(null);

  /* Manual form state */
  const [mealName, setMealName]           = useState("");
  const [servingAmount, setServingAmount] = useState(1);
  const [servingUnit, setServingUnit]     = useState("Plate");
  const [category, setCategory]           = useState("Breakfast");
  const [description, setDescription]     = useState("");
  const [calories, setCalories]           = useState(350);
  const [protein, setProtein]             = useState(15);
  const [carbs, setCarbs]                 = useState(40);
  const [fat, setFat]                     = useState(12);
  const [manualImage, setManualImage]     = useState<string | null>(null);

  /* AI flow state */
  const [textInput, setTextInput]         = useState("");
  const [barcodeInput, setBarcodeInput]   = useState("");
  const [imagePreview, setImagePreview]   = useState<string | null>(null);
  const [estimate, setEstimate]           = useState<NutritionEstimate | null>(null);
  const [isDragging, setIsDragging]       = useState(false);

  const photoInputRef  = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const manualImgRef   = useRef<HTMLInputElement>(null);

  /* ── Handlers: AI Photo flow ── */
  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setStage("analyzing");
    try {
      const { base64, mimeType, dataUrl } = await compressImage(file);
      setImagePreview(dataUrl);
      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "image", imageBase64: base64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't analyze that photo.");
      setEstimate(data as NutritionEstimate);
      setStage("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStage("capture");
    }
  }

  /* ── Handlers: AI Text Describe flow ── */
  async function handleTextAnalyze() {
    if (!textInput.trim()) return;
    setError(null);
    setStage("analyzing");
    setImagePreview(null);
    try {
      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "text", description: textInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't analyze that meal.");
      setEstimate(data as NutritionEstimate);
      setStage("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStage("capture");
    }
  }

  /* ── Handlers: Barcode lookup flow ── */
  async function handleBarcodeLookup(codeToLookup?: string) {
    const code = (codeToLookup || barcodeInput).trim();
    if (!code) {
      setError("Please enter a valid barcode number.");
      return;
    }
    setError(null);
    setStage("analyzing");
    setImagePreview(null);
    try {
      const res = await fetch(`/api/barcode/${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not find product for this barcode.");
      setEstimate({
        food: data.food,
        calories: data.calories,
        protein: data.protein,
        carbs: data.carbs,
        fat: data.fat,
        fiber: data.fiber || 0,
        sugar: data.sugar || 0,
        confidence: data.confidence || 95,
        notes: data.notes || "Looked up via Barcode OpenFoodFacts database.",
      });
      if (data.imageUrl) {
        setImagePreview(data.imageUrl);
      }
      setStage("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Barcode lookup failed.");
      setStage("capture");
    }
  }

  /* ── Handlers: Drag & Drop ── */
  function onDropFile(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      handleFile(file);
    }
  }

  function updateEstimateField(key: keyof NutritionEstimate, value: string) {
    if (!estimate) return;
    const isNum = key !== "food" && key !== "notes";
    setEstimate({ ...estimate, [key]: isNum ? Number(value) || 0 : value });
  }

  /* ── Save AI Estimated Meal ── */
  async function handleSaveAI() {
    if (!estimate) return;
    const now = new Date();
    const meal: Meal = {
      ...estimate,
      id: crypto.randomUUID(),
      timestamp: now.toISOString(),
      imageUrl: imagePreview ?? undefined,
    };
    addMeal(meal);
    try {
      await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: meal.id,
          timestamp: now.toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).replace(" ", "T"),
          foodName: meal.food,
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs,
          fat: meal.fat,
          fiber: meal.fiber,
          sugar: meal.sugar,
          notes: meal.notes,
          userEmail,
        }),
      });
    } catch {}
    setStage("saved");
    setTimeout(() => router.push("/"), 1200);
  }

  /* ── Save Manual Meal ── */
  async function handleSaveManual() {
    if (!mealName.trim()) {
      setError("Please enter a meal name.");
      return;
    }
    setError(null);
    const now = new Date();
    const fullNotes = [
      category ? `[${category}]` : "",
      servingAmount ? `${servingAmount} ${servingUnit}` : "",
      description.trim(),
    ].filter(Boolean).join(" · ");

    const meal: Meal = {
      id: crypto.randomUUID(),
      timestamp: now.toISOString(),
      food: mealName.trim(),
      calories: Number(calories) || 0,
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fat: Number(fat) || 0,
      fiber: 0,
      sugar: 0,
      confidence: 100,
      notes: fullNotes,
      imageUrl: manualImage ?? undefined,
    };
    addMeal(meal);
    try {
      await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: meal.id,
          timestamp: now.toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).replace(" ", "T"),
          foodName: meal.food,
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs,
          fat: meal.fat,
          fiber: 0,
          sugar: 0,
          notes: meal.notes,
          userEmail,
        }),
      });
    } catch {}
    setStage("saved");
    setTimeout(() => router.push("/"), 1200);
  }

  async function handleManualImageFile(file: File | undefined) {
    if (!file) return;
    try {
      const { dataUrl } = await compressImage(file);
      setManualImage(dataUrl);
    } catch {}
  }

  const caloriePct = Math.min((calories || 0) / 3000, 1);

  /* ═══════════════════ RENDER ═══════════════════ */

  /* ── Analyzing Screen ── */
  if (stage === "analyzing") {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-6 text-center">
        {imagePreview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imagePreview} alt="Analyzing" className="h-44 w-44 rounded-3xl object-cover shadow-2xl border-2 border-orange/40 animate-pulse" />
        ) : (
          <div className="h-28 w-28 rounded-3xl bg-surface-2 border border-border flex items-center justify-center shadow-lg">
            <Sparkles size={40} className="text-orange animate-spin" />
          </div>
        )}
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2">
            {[0, 0.18, 0.36].map((delay, i) => (
              <motion.span
                key={i}
                className="h-3 w-3 rounded-full bg-orange"
                animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.15, 0.85] }}
                transition={{ duration: 1.2, repeat: Infinity, delay }}
              />
            ))}
          </div>
          <h2 className="text-[20px] font-black text-text-primary tracking-tight">Analyzing with Gemini AI…</h2>
          <p className="text-[13px] text-text-tertiary max-w-sm">
            Calculating calories, protein, carbohydrates, fat, fiber and nutritional insights.
          </p>
        </div>
      </div>
    );
  }

  /* ── Result & Edit Review Screen ── */
  if (stage === "result" && estimate) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto pb-10">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-border/50">
          <button
            onClick={() => { setStage("capture"); setEstimate(null); }}
            className="flex items-center gap-2 text-[13px] font-bold text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Logging
          </button>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/20">
              {estimate.confidence}% AI Confidence
            </span>
          </div>
        </div>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Media & Notes */}
          <div className="lg:col-span-5 space-y-4">
            {imagePreview ? (
              <div className="rounded-3xl overflow-hidden border border-border shadow-card h-64 relative bg-surface-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imagePreview} alt={estimate.food} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-border p-8 text-center bg-surface/50 flex flex-col items-center justify-center">
                <Sparkles size={36} className="text-orange mb-2" />
                <p className="text-[14px] font-bold text-text-primary">AI Estimated Record</p>
                <p className="text-[11.5px] text-text-tertiary mt-1">Generated from your natural language description</p>
              </div>
            )}

            {/* AI Notes Card */}
            <div className="rounded-2xl bg-surface border border-border/60 shadow-card p-4 space-y-2">
              <label className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider block">
                AI Nutritional Note
              </label>
              <textarea
                value={estimate.notes || ""}
                onChange={(e) => updateEstimateField("notes", e.target.value)}
                rows={3}
                className="w-full rounded-xl bg-surface-2 border border-border/50 px-3.5 py-2.5 text-[13px] text-text-primary focus:outline-none focus:border-orange/50 resize-none leading-relaxed"
                placeholder="Nutritional breakdown comments..."
              />
            </div>
          </div>

          {/* Right Column: Editable Metrics & Actions */}
          <div className="lg:col-span-7 space-y-4">
            {/* Meal Name Input */}
            <div className="rounded-2xl bg-surface border border-border/60 shadow-card p-4 space-y-2">
              <label className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider block">
                Food / Meal Name
              </label>
              <input
                value={estimate.food}
                onChange={(e) => updateEstimateField("food", e.target.value)}
                className="w-full rounded-xl bg-surface-2 border border-border/50 px-4 py-3 text-[16px] font-bold text-text-primary focus:outline-none focus:border-orange/50 transition-colors"
                placeholder="e.g. Grilled Chicken Salad"
              />
            </div>

            {/* Macronutrient Grid */}
            <div className="rounded-2xl bg-surface border border-border/60 shadow-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider">
                  Macronutrient Breakdown (Editable)
                </label>
                <span className="text-[11px] font-semibold text-text-secondary">Click any value to adjust</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { key: "calories", label: "Calories", unit: "kcal", color: "text-orange", bg: "border-orange/20" },
                  { key: "protein",  label: "Protein",  unit: "g",    color: "text-protein", bg: "border-protein/20" },
                  { key: "carbs",    label: "Carbs",    unit: "g",    color: "text-carbs", bg: "border-carbs/20" },
                  { key: "fat",      label: "Fat",      unit: "g",    color: "text-fat", bg: "border-fat/20" },
                  { key: "fiber",    label: "Fiber",    unit: "g",    color: "text-emerald-500", bg: "border-emerald-500/20" },
                  { key: "sugar",    label: "Sugar",    unit: "g",    color: "text-pink-500", bg: "border-pink-500/20" },
                ].map(({ key, label, unit, color, bg }) => (
                  <div key={key} className={`rounded-xl bg-surface-2 p-3 border ${bg} text-center`}>
                    <p className="text-[10.5px] font-bold text-text-tertiary uppercase">{label}</p>
                    <div className="flex items-center justify-center gap-1 mt-1">
                      <input
                        type="number"
                        inputMode="decimal"
                        value={String(estimate[key as keyof NutritionEstimate] || 0)}
                        onChange={(e) => updateEstimateField(key as keyof NutritionEstimate, e.target.value)}
                        className={`w-20 bg-transparent text-center text-[18px] font-black ${color} focus:outline-none tabular`}
                      />
                      <span className="text-[11px] font-semibold text-text-tertiary">{unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => { setStage("capture"); setEstimate(null); }}
                className="w-1/3 py-3.5 px-4 rounded-2xl bg-surface-2 border border-border text-[13px] font-bold text-text-secondary hover:text-text-primary transition-all active:scale-95"
              >
                Discard
              </button>
              <button
                onClick={handleSaveAI}
                className="flex-1 py-3.5 px-6 rounded-2xl text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-lg hover:shadow-orange/20 active:scale-95 transition-all"
                style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
              >
                <Check size={18} strokeWidth={2.5} />
                <span>Save to History</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Success Celebration Screen ── */
  if (stage === "saved") {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 280, damping: 20 }}
          className="h-20 w-20 rounded-full flex items-center justify-center bg-orange text-white shadow-xl shadow-orange/30"
        >
          <Check size={40} strokeWidth={3} />
        </motion.div>
        <h2 className="text-[24px] font-black text-text-primary">Meal Logged! 🎉</h2>
        <p className="text-[13.5px] text-text-secondary">Your calories, macros, and streak have updated.</p>
      </div>
    );
  }

  /* ── Main Unified Logging View (Desktop Tabs + Responsive Cards) ── */
  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* ── Top Header ── */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/")}
            className="h-10 w-10 flex items-center justify-center rounded-2xl bg-surface border border-border shadow-xs hover:bg-surface-2 transition-all active:scale-95"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft size={18} className="text-text-primary" />
          </button>
          <div>
            <h1 className="text-[22px] md:text-[26px] font-black text-text-primary tracking-tight">
              Log Meal & Nutrition
            </h1>
            <p className="text-[12px] text-text-tertiary">
              Fast tracking with Gemini AI, Barcode Scanner, or Manual Input
            </p>
          </div>
        </div>
      </div>

      {/* ── Quick 1-Tap Re-log Favorites Strip ── */}
      <section>
        <QuickFavorites />
      </section>

      {/* ── Mode Navigation Tabs ── */}
      <div className="flex rounded-2xl bg-surface border border-border/60 p-1.5 gap-1.5 shadow-card">
        {[
          { id: "text",    label: "AI Describe", icon: Type    },
          { id: "photo",   label: "Photo Scan",  icon: Camera  },
          { id: "barcode", label: "Barcode",     icon: QrCode  },
          { id: "manual",  label: "Manual Entry",icon: Sparkles},
        ].map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => { setActiveTab(id as CaptureTab); setError(null); }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-[13px] font-bold transition-all active:scale-98 ${
                active
                  ? "bg-orange text-white shadow-md"
                  : "text-text-secondary hover:text-text-primary hover:bg-surface-2"
              }`}
            >
              <Icon size={16} strokeWidth={active ? 2.5 : 2} />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Error alert if any */}
      {error && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-danger/10 border border-danger/25 text-danger text-[13px]">
          <AlertCircle size={16} className="shrink-0" />
          <p className="font-semibold">{error}</p>
        </div>
      )}

      {/* ── Hidden File Inputs ── */}
      <input ref={photoInputRef}  type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
      <input ref={uploadInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
      <input ref={manualImgRef}   type="file" accept="image/*" className="hidden" onChange={(e) => handleManualImageFile(e.target.files?.[0])} />

      {/* ── TAB 1: AI Describe (Text) ── */}
      {activeTab === "text" && (
        <div className="rounded-3xl bg-surface border border-border/60 shadow-card p-6 md:p-8 space-y-5">
          <div>
            <label className="block text-[14px] font-bold text-text-primary mb-1">
              Describe what you ate or drank
            </label>
            <p className="text-[12px] text-text-tertiary mb-3">
              Type naturally in any language with portion sizes (e.g. &quot;2 slices of pepperoni pizza and a can of diet coke&quot;).
            </p>
            <div className="relative">
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    handleTextAnalyze();
                  }
                }}
                rows={4}
                maxLength={400}
                placeholder="e.g. Grilled chicken breast 150g with steamed broccoli and brown rice..."
                className="w-full rounded-2xl bg-surface-2 border border-border/70 p-4 text-[14.5px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-orange/60 resize-none leading-relaxed transition-colors"
              />
              <span className="absolute right-3.5 bottom-3 text-[11px] text-text-tertiary">
                {textInput.length}/400
              </span>
            </div>
          </div>

          {/* Quick Inspiration Chips */}
          <div>
            <p className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider mb-2">
              Quick Suggestions:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_TEXT_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setTextInput(prompt)}
                  className="px-3 py-1.5 rounded-xl bg-surface-2 border border-border/50 text-[12px] text-text-secondary hover:text-orange hover:border-orange/40 active:scale-95 transition-all text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <span className="text-[11.5px] text-text-tertiary hidden sm:inline">
              Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border text-[10px]">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border text-[10px]">Enter</kbd> to analyze
            </span>
            <button
              disabled={!textInput.trim()}
              onClick={handleTextAnalyze}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl text-white font-bold text-[14.5px] flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-all shadow-md ml-auto"
              style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
            >
              <Sparkles size={16} />
              <span>Analyze with AI</span>
            </button>
          </div>
        </div>
      )}

      {/* ── TAB 2: Photo Scan (Drag & Drop + Camera) ── */}
      {activeTab === "photo" && (
        <div className="rounded-3xl bg-surface border border-border/60 shadow-card p-6 md:p-8 space-y-5">
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDropFile}
            onClick={() => uploadInputRef.current?.click()}
            className={`rounded-3xl border-2 border-dashed p-10 md:p-14 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
              isDragging
                ? "border-orange bg-orange/10 scale-[1.01]"
                : "border-border/70 bg-surface-2/40 hover:border-orange/50 hover:bg-surface-2/70"
            }`}
          >
            <div className="h-18 w-18 rounded-3xl bg-orange/15 text-orange flex items-center justify-center shadow-inner">
              <Camera size={34} />
            </div>
            <div>
              <p className="text-[16px] font-bold text-text-primary">
                Drag and drop your food photo here
              </p>
              <p className="text-[12.5px] text-text-tertiary mt-1">
                or click to browse from your computer / gallery (JPG, PNG, HEIC)
              </p>
            </div>

            <div className="flex items-center gap-3 mt-3">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); photoInputRef.current?.click(); }}
                className="px-4 py-2 rounded-xl bg-orange text-white text-[12.5px] font-bold flex items-center gap-1.5 shadow-sm active:scale-95"
              >
                <Camera size={14} /> Open Camera
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); uploadInputRef.current?.click(); }}
                className="px-4 py-2 rounded-xl bg-surface border border-border text-text-primary text-[12.5px] font-bold flex items-center gap-1.5 active:scale-95"
              >
                <Upload size={14} /> Choose File
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: Barcode Lookup ── */}
      {activeTab === "barcode" && (
        <div className="rounded-3xl bg-surface border border-border/60 shadow-card p-6 md:p-8 space-y-6">
          <div className="max-w-md mx-auto text-center space-y-2">
            <div className="h-16 w-16 rounded-3xl bg-orange/15 text-orange flex items-center justify-center mx-auto shadow-inner">
              <QrCode size={32} />
            </div>
            <h2 className="text-[18px] font-bold text-text-primary">Barcode Nutrition Lookup</h2>
            <p className="text-[12.5px] text-text-tertiary">
              Enter any retail product barcode (UPC / EAN) for official verified nutrition facts.
            </p>
          </div>

          <div className="max-w-md mx-auto space-y-3">
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleBarcodeLookup();
                }}
                placeholder="e.g. 5449000000996"
                className="w-full rounded-2xl bg-surface-2 border border-border/80 px-4 py-3.5 text-center font-mono tracking-widest text-[18px] text-text-primary focus:outline-none focus:border-orange/60"
              />
            </div>

            <button
              disabled={!barcodeInput.trim()}
              onClick={() => handleBarcodeLookup()}
              className="w-full py-3.5 rounded-2xl text-white font-bold text-[14.5px] flex items-center justify-center gap-2 disabled:opacity-40 active:scale-95 transition-all shadow-md"
              style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
            >
              <Sparkles size={16} />
              <span>Lookup Nutrition</span>
            </button>
          </div>

          {/* Quick Sample Barcodes */}
          <div className="pt-2 border-t border-border/40 text-center">
            <p className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider mb-2.5">
              Try popular sample items:
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SAMPLE_BARCODES.map((sample) => (
                <button
                  key={sample.code}
                  onClick={() => {
                    setBarcodeInput(sample.code);
                    handleBarcodeLookup(sample.code);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-surface-2 border border-border/60 text-[12px] font-semibold text-text-secondary hover:text-orange hover:border-orange/40 active:scale-95 transition-all"
                >
                  {sample.label} ({sample.code.slice(0, 4)}...)
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: Manual Entry ── */}
      {activeTab === "manual" && (
        <div className="rounded-3xl bg-surface border border-border/60 shadow-card p-6 md:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Left Column: General info & Meal image */}
            <div className="space-y-4">
              <p className="text-[12px] font-bold text-text-tertiary uppercase tracking-wider">
                Meal Details
              </p>

              <div>
                <label className="block text-[12px] font-semibold text-text-secondary mb-1">
                  Meal Name *
                </label>
                <input
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  placeholder="e.g. Homemade Chicken Fried Rice"
                  className="w-full rounded-xl bg-surface-2 border border-border/70 px-4 py-2.5 text-[14px] text-text-primary focus:outline-none focus:border-orange/60"
                />
              </div>

              {/* Serving Amount & Unit */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-text-secondary mb-1">
                    Serving Amount
                  </label>
                  <div className="flex items-center gap-2 rounded-xl bg-surface-2 border border-border/70 px-3 py-1.5">
                    <button
                      type="button"
                      onClick={() => setServingAmount(Math.max(1, servingAmount - 1))}
                      className="h-7 w-7 flex items-center justify-center rounded-lg bg-surface hover:bg-surface-2 text-text-primary shrink-0"
                    >
                      <Minus size={13} />
                    </button>
                    <input
                      type="number"
                      value={servingAmount || ""}
                      onChange={(e) => setServingAmount(Math.max(1, Number(e.target.value)))}
                      className="flex-1 bg-transparent text-center text-[15px] font-bold text-text-primary tabular w-full outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setServingAmount(servingAmount + 1)}
                      className="h-7 w-7 flex items-center justify-center rounded-lg bg-orange text-white shrink-0"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-text-secondary mb-1">
                    Serving Unit
                  </label>
                  <div className="relative">
                    <select
                      value={servingUnit}
                      onChange={(e) => setServingUnit(e.target.value)}
                      className="w-full rounded-xl bg-surface-2 border border-border/70 px-3 py-2.5 text-[13.5px] text-text-primary appearance-none focus:outline-none focus:border-orange/60"
                    >
                      {SERVING_UNITS.map((u) => <option key={u}>{u}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Meal Category */}
              <div>
                <label className="block text-[12px] font-semibold text-text-secondary mb-1">
                  Category
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {MEAL_CATEGORIES.map((c) => {
                    const sel = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategory(c.id)}
                        className={`py-2 px-2 rounded-xl text-[12px] font-bold border transition-all ${
                          sel
                            ? "bg-orange/15 text-orange border-orange/40"
                            : "bg-surface-2 text-text-secondary border-border/60 hover:text-text-primary"
                        }`}
                      >
                        {c.emoji} {c.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Photo Attachment */}
              <div>
                <label className="block text-[12px] font-semibold text-text-secondary mb-1">
                  Attach Photo (Optional)
                </label>
                {manualImage ? (
                  <div className="relative rounded-2xl overflow-hidden h-32 border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={manualImage} alt="Meal Preview" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setManualImage(null)}
                      className="absolute top-2 right-2 h-7 w-7 flex items-center justify-center rounded-full bg-black/60 text-white text-[12px]"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => manualImgRef.current?.click()}
                    className="w-full py-3 rounded-xl border border-dashed border-border/80 bg-surface-2/40 hover:bg-surface-2 text-[12.5px] font-semibold text-text-secondary flex items-center justify-center gap-2 transition-colors"
                  >
                    <ImageIcon size={15} /> Add meal photo
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Nutrition sliders & save */}
            <div className="space-y-4">
              <p className="text-[12px] font-bold text-text-tertiary uppercase tracking-wider">
                Nutritional Values
              </p>

              {/* Calories Slider */}
              <div className="rounded-2xl bg-surface-2 border border-border/60 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-text-primary flex items-center gap-1.5">
                    <Flame size={15} className="text-orange" />
                    Calories
                  </span>
                  <span className="text-[16px] font-black text-orange tabular">
                    {calories} kcal <span className="text-[11px] font-normal text-text-tertiary">({calorieLabel(calories)})</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2500}
                  step={10}
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                  className="w-full accent-orange cursor-pointer"
                />
              </div>

              {/* Macros 3-Col Inputs */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: "Protein", val: protein, set: setProtein, color: "text-protein" },
                  { label: "Carbs",   val: carbs,   set: setCarbs,   color: "text-carbs"   },
                  { label: "Fat",     val: fat,     set: setFat,     color: "text-fat"     },
                ].map(({ label, val, set, color }) => (
                  <div key={label} className="rounded-xl bg-surface-2 border border-border/60 p-3 text-center">
                    <label className="text-[11px] font-bold text-text-tertiary uppercase block mb-1">
                      {label}
                    </label>
                    <div className="flex items-center justify-center gap-0.5">
                      <input
                        type="number"
                        value={val}
                        onChange={(e) => set(Number(e.target.value))}
                        className={`w-14 bg-transparent text-center text-[17px] font-black ${color} focus:outline-none tabular`}
                      />
                      <span className="text-[11px] text-text-tertiary">g</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Description */}
              <div>
                <label className="block text-[12px] font-semibold text-text-secondary mb-1">
                  Notes / Description (Optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Cooked in 1 tbsp olive oil, extra chili..."
                  rows={2}
                  maxLength={200}
                  className="w-full rounded-xl bg-surface-2 border border-border/70 p-3 text-[13px] text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-orange/60 resize-none"
                />
              </div>

              {/* Submit CTA */}
              <button
                onClick={handleSaveManual}
                className="w-full py-4 rounded-2xl text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-lg hover:shadow-orange/20 active:scale-95 transition-all mt-4"
                style={{ background: "linear-gradient(135deg, var(--accent-orange), #C45F00)" }}
              >
                <Plus size={18} strokeWidth={2.5} />
                <span>Log Meal to History</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
