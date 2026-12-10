import { NextRequest, NextResponse } from "next/server";
import { generateDailySummary, GeminiConfigError, GeminiAnalysisError } from "@/lib/gemini";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { meals, totals, goals, dateLabel } = body;

    if (!totals || !goals) {
      return NextResponse.json({ error: "Missing daily totals or targets." }, { status: 400 });
    }

    const summary = await generateDailySummary(
      Array.isArray(meals) ? meals : [],
      totals,
      goals,
      dateLabel || "Today"
    );

    return NextResponse.json(summary);
  } catch (err) {
    if (err instanceof GeminiConfigError) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
    if (err instanceof GeminiAnalysisError) {
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    console.error("Unexpected /api/daily-summary error:", err);
    return NextResponse.json(
      { error: "Failed to generate AI daily summary. Please try again." },
      { status: 500 }
    );
  }
}
