import { NextRequest, NextResponse } from "next/server";
import { analyzeMealImage, analyzeMealText, GeminiConfigError, GeminiAnalysisError } from "@/lib/gemini";

export const runtime = "nodejs";

// ~8MB of raw image data (base64 is ~33% larger, still comfortably under
// Gemini's 20MB inline-data request limit) — big enough for a phone photo
// after client-side compression, small enough to analyze in a few seconds.
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_LENGTH = 300;

interface AnalyzeRequestBody {
  mode: "image" | "text";
  imageBase64?: string;
  mimeType?: string;
  description?: string;
}

export async function POST(req: NextRequest) {
  let body: AnalyzeRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    if (body.mode === "image") {
      const { imageBase64, mimeType } = body;

      if (!imageBase64 || !mimeType) {
        return NextResponse.json({ error: "Missing image data." }, { status: 400 });
      }
      if (!mimeType.startsWith("image/")) {
        return NextResponse.json({ error: "That file isn't an image." }, { status: 400 });
      }
      // Rough size check on the base64 string (base64 ≈ raw bytes * 4/3).
      const approxRawBytes = (imageBase64.length * 3) / 4;
      if (approxRawBytes > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          { error: "That photo is too large. Try a smaller image or take a new photo." },
          { status: 413 }
        );
      }

      const result = await analyzeMealImage(imageBase64, mimeType);
      return NextResponse.json(result);
    }

    if (body.mode === "text") {
      const description = body.description?.trim();
      if (!description) {
        return NextResponse.json({ error: "Please describe what you ate." }, { status: 400 });
      }
      if (description.length > MAX_TEXT_LENGTH) {
        return NextResponse.json(
          { error: `Keep the description under ${MAX_TEXT_LENGTH} characters.` },
          { status: 400 }
        );
      }

      const result = await analyzeMealText(description);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Unknown request mode." }, { status: 400 });
  } catch (err) {
    if (err instanceof GeminiConfigError) {
      // Server misconfiguration, not a user error — 500 is correct here.
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
    if (err instanceof GeminiAnalysisError) {
      // 502: we reached our server fine, but the upstream AI call failed.
      return NextResponse.json({ error: err.message }, { status: 502 });
    }
    console.error("Unexpected /api/analyze-meal error:", err);
    return NextResponse.json(
      { error: "Something went wrong analyzing that meal. Please try again." },
      { status: 500 }
    );
  }
}
