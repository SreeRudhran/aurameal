import { GoogleGenAI, Type } from "@google/genai";
import type { NutritionEstimate, DailySummary, DailyGoals, DailyTotals, Meal } from "@/types";

/**
 * Server-only Gemini integration.
 *
 * This file must never be imported from a Client Component — it reads
 * GEMINI_API_KEY, which should never reach the browser. It's only ever
 * called from Route Handlers under src/app/api/.
 *
 * Model choice: overridable with GEMINI_MODEL in .env.local. Defaults to
 * a current-generation stable Flash model. Google periodically retires
 * older model IDs (see https://ai.google.dev/gemini-api/docs/changelog) —
 * if analysis starts failing with a "model not found" error, that's the
 * first place to check.
 */
const MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";

export class GeminiConfigError extends Error {}
export class GeminiAnalysisError extends Error {}

let cachedClient: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiConfigError(
      "GEMINI_API_KEY is not set. Add it to a .env.local file (see .env.example)."
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey });
  }
  return cachedClient;
}

// Structured output schema — Gemini is constrained to return exactly this
// shape, so we never have to defensively parse loose/markdown-wrapped JSON.
const NUTRITION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    food: {
      type: Type.STRING,
      description: "Short, human-readable name of the meal, e.g. 'Chicken Biryani'.",
    },
    calories: { type: Type.NUMBER, description: "Estimated total calories (kcal)." },
    protein: { type: Type.NUMBER, description: "Estimated protein in grams." },
    carbs: { type: Type.NUMBER, description: "Estimated carbohydrates in grams." },
    fat: { type: Type.NUMBER, description: "Estimated fat in grams." },
    fiber: { type: Type.NUMBER, description: "Estimated dietary fiber in grams." },
    sugar: { type: Type.NUMBER, description: "Estimated sugar in grams." },
    confidence: {
      type: Type.NUMBER,
      description: "0-100 confidence score in this estimate.",
    },
    notes: {
      type: Type.STRING,
      description:
        "One short, friendly sentence of nutrition feedback specific to this meal (e.g. 'Good protein. Slightly high oil.'). Under 20 words.",
    },
  },
  required: ["food", "calories", "protein", "carbs", "fat", "fiber", "sugar", "confidence", "notes"],
  propertyOrdering: ["food", "calories", "protein", "carbs", "fat", "fiber", "sugar", "confidence", "notes"],
};

const SYSTEM_PROMPT = `You are the nutrition-estimation engine inside "AI Food Tracker", a personal food logging app.

Given a photo of a meal, or a short text description of what someone ate, identify the food and estimate its nutrition as realistically as possible, using typical home-cooked or restaurant portion sizes for the cuisine shown/described.

Rules:
- CRITICAL: If the user explicitly provides a weight (e.g., "60g", "100 grams", "2 oz") or a specific quantity, you MUST calculate the calories and macros strictly based on that exact mathematical weight, NOT a standard portion size! (e.g., 60g of Dosa is only about 100-130 calories, NOT 600 calories).
- If multiple distinct items are present, treat them as one combined meal entry and pick a concise name that covers all of them (e.g. "Dosa, Sambar & Chutney").
- Never refuse or return zeros just because you're uncertain — always give your best realistic estimate, and reflect your uncertainty honestly in the "confidence" field instead.
- "confidence" is 0-100: lower it when the photo is unclear, the portion size is ambiguous, or the description is vague.
- "notes" must be one short, specific, friendly sentence (under 20 words) — practical feedback like calling out high protein, high oil, high sugar, or good fiber. No generic filler like "looks tasty".
- Respond with ONLY the JSON object matching the provided schema. No markdown, no extra commentary.`;

/** Clamp/round raw model output into safe, display-ready numbers. */
function sanitize(raw: unknown): NutritionEstimate {
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, fallback = 0) => {
    const n = typeof v === "number" ? v : parseFloat(String(v));
    return Number.isFinite(n) ? Math.max(0, Math.round(n * 10) / 10) : fallback;
  };
  return {
    food: typeof r.food === "string" && r.food.trim() ? r.food.trim().slice(0, 80) : "Unknown meal",
    calories: Math.round(num(r.calories)),
    protein: num(r.protein),
    carbs: num(r.carbs),
    fat: num(r.fat),
    fiber: num(r.fiber),
    sugar: num(r.sugar),
    confidence: Math.min(100, Math.max(0, Math.round(num(r.confidence, 50)))),
    notes: typeof r.notes === "string" ? r.notes.trim().slice(0, 200) : "",
  };
}

/** Turn SDK/network failures into one friendly, UI-safe error message. */
function classifyError(err: unknown): GeminiAnalysisError {
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return new GeminiAnalysisError(
      "AI Food Tracker has hit its request limit for now. Please try again in a minute."
    );
  }
  if (lower.includes("api key not valid") || lower.includes("401") || lower.includes("permission")) {
    return new GeminiAnalysisError(
      "Gemini rejected the request — double-check GEMINI_API_KEY in .env.local."
    );
  }
  if (lower.includes("400") || lower.includes("invalid")) {
    return new GeminiAnalysisError(
      "Gemini couldn't process that meal. Try a clearer photo or a simpler description."
    );
  }
  if (lower.includes("fetch failed") || lower.includes("network") || lower.includes("enotfound")) {
    return new GeminiAnalysisError("Couldn't reach Gemini — check your internet connection.");
  }
  return new GeminiAnalysisError("Something went wrong analyzing that meal. Please try again.");
}

async function runGemini(contents: unknown): Promise<NutritionEstimate> {
  const ai = getClient();

  let responseText: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      contents: contents as any,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: NUTRITION_SCHEMA,
      },
    });
    responseText = response.text;
  } catch (err) {
    throw classifyError(err);
  }

  if (!responseText) {
    throw new GeminiAnalysisError("Gemini returned an empty response. Please try again.");
  }

  try {
    const parsed = JSON.parse(responseText);
    return sanitize(parsed);
  } catch {
    throw new GeminiAnalysisError("Gemini returned an unexpected response. Please try again.");
  }
}

/** Analyze a meal from a photo. `base64` must NOT include the "data:" prefix. */
export function analyzeMealImage(base64: string, mimeType: string): Promise<NutritionEstimate> {
  return runGemini([
    { inlineData: { mimeType, data: base64 } },
    { text: "Identify this meal and estimate its nutrition." },
  ]);
}

/** Analyze a meal from a free-text description like "two idlis with sambar". */
export function analyzeMealText(description: string): Promise<NutritionEstimate> {
  return runGemini([
    { text: `Estimate the nutrition for this meal, described by the user: "${description}"` },
  ]);
}

const DAILY_SUMMARY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    grade: {
      type: Type.STRING,
      description: "Letter grade for the day's nutrition: A+, A, A-, B+, B, or C.",
    },
    headline: {
      type: Type.STRING,
      description: "One punchy, inspiring summary sentence (under 15 words).",
    },
    highlights: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 to 3 bullet points of positive nutrition habits from the day.",
    },
    improvements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "1 to 2 specific, gentle improvements or tips for tomorrow.",
    },
    macroAdvice: {
      type: Type.STRING,
      description: "One clear sentence analyzing protein, carbs, and fat balance.",
    },
    suggestedSnack: {
      type: Type.STRING,
      description: "A quick, healthy food or snack recommendation tailored to any missing macros.",
    },
  },
  required: ["grade", "headline", "highlights", "improvements", "macroAdvice"],
};

/** Generate an AI nutrition coaching report for a specific day. */
export async function generateDailySummary(
  meals: Meal[],
  totals: DailyTotals,
  goals: DailyGoals,
  dateLabel: string
): Promise<DailySummary> {
  const ai = getClient();

  const mealsList = meals.map(m => `- ${m.food} (${m.calories} kcal, P: ${m.protein}g, C: ${m.carbs}g, F: ${m.fat}g)`).join("\n");

  const prompt = `You are an elite, empathetic, Apple Health-style nutrition coach analyzing a user's food log for ${dateLabel}.

User's Daily Targets:
- Target Calories: ${goals.calories} kcal
- Target Protein: ${goals.protein}g
- Target Carbs: ${goals.carbs}g
- Target Fat: ${goals.fat}g
- Target Water: ${goals.water}ml

Actual Consumed:
- Total Calories: ${totals.calories} kcal
- Total Protein: ${totals.protein}g
- Total Carbs: ${totals.carbs}g
- Total Fat: ${totals.fat}g
- Water: ${totals.water}ml

Meals Logged:
${mealsList || "No meals logged."}

Evaluate the day constructively. Be concise, scientific, and motivating. Provide a grade (A+, A, A-, B+, B, C), a short headline, 2-3 highlights, 1-2 practical improvements, a macro evaluation, and an optional snack suggestion. Respond with ONLY the schema JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [{ text: prompt }],
      config: {
        responseMimeType: "application/json",
        responseSchema: DAILY_SUMMARY_SCHEMA,
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return {
      grade: parsed.grade || "B+",
      headline: parsed.headline || "Balanced day with steady progress.",
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : ["Tracked meals consistently."],
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements : ["Keep balancing protein across meals."],
      macroAdvice: parsed.macroAdvice || "Macros are in a reasonable range.",
      suggestedSnack: parsed.suggestedSnack || undefined,
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    throw classifyError(err);
  }
}

