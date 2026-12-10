import { NextResponse } from "next/server";
import { getSheetsClient, SPREADSHEET_ID, ensureUserSheetTab } from "@/lib/sheets";

function parseHealthNumber(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === "number") return isNaN(val) ? 0 : Math.round(val);
  if (Array.isArray(val)) {
    return Math.round(val.reduce((sum, item) => sum + parseHealthNumber(item), 0));
  }
  if (typeof val === "object") {
    if ("value" in val) return parseHealthNumber(val.value);
    if ("quantity" in val) return parseHealthNumber(val.quantity);
    if ("amount" in val) return parseHealthNumber(val.amount);
  }
  const str = String(val).replace(/,/g, "");
  const match = str.match(/[\d.]+/);
  return match ? Math.round(parseFloat(match[0])) : 0;
}

interface HealthEntry {
  activeCalories: number;
  stepCount: number;
  weightKg: number | null;
  lastSyncedAt: string;
}

const healthMemoryCache = new Map<string, HealthEntry>();

// POST: Receive Apple Health webhook / iOS Shortcut data
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userEmail, activeCalories, stepCount, weightKg } = body;

    if (!userEmail) {
      return NextResponse.json({ error: "Missing userEmail" }, { status: 400 });
    }

    const emailKey = userEmail.toLowerCase().trim();
    const parsedCalories = parseHealthNumber(activeCalories);
    const parsedSteps = parseHealthNumber(stepCount);
    const parsedWeight = weightKg ? parseHealthNumber(weightKg) : 0;

    const now = new Date();
    const timestampISO = now.toISOString();

    const healthRecord: HealthEntry = {
      activeCalories: parsedCalories,
      stepCount: parsedSteps,
      weightKg: parsedWeight > 0 ? parsedWeight : null,
      lastSyncedAt: timestampISO,
    };

    healthMemoryCache.set(emailKey, healthRecord);

    // Save to Google Sheets tab "Health"
    try {
      const sheets = await getSheetsClient();
      const tabName = await ensureUserSheetTab(sheets, "Health", userEmail);
      const row = [
        timestampISO,
        now.toISOString().split("T")[0],
        parsedCalories,
        parsedSteps,
        parsedWeight > 0 ? parsedWeight : "",
        userEmail,
      ];
      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: `${tabName}!A:F`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [row] },
      });
    } catch (err) {
      console.error("Error saving Health to Google Sheets:", err);
    }

    return NextResponse.json({
      success: true,
      ...healthRecord,
    });
  } catch (error) {
    console.error("Error in /api/health-sync:", error);
    return NextResponse.json({ error: "Failed to process Apple Health sync" }, { status: 500 });
  }
}

// GET: Fetch user's latest synced Apple Health metrics
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userEmail = searchParams.get("userEmail");

    if (!userEmail) {
      return NextResponse.json({ error: "Missing userEmail" }, { status: 400 });
    }

    const emailKey = userEmail.toLowerCase().trim();
    const cached = healthMemoryCache.get(emailKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // Try reading from Google Sheets tab
    try {
      const sheets = await getSheetsClient();
      const tabName = await ensureUserSheetTab(sheets, "Health", userEmail);
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: `${tabName}!A:F`,
      });

      const rows = response.data.values || [];
      if (rows.length > 1) {
        const lastRow = rows[rows.length - 1];
        const record: HealthEntry = {
          lastSyncedAt: lastRow[0] || new Date().toISOString(),
          activeCalories: Number(lastRow[2]) || 0,
          stepCount: Number(lastRow[3]) || 0,
          weightKg: Number(lastRow[4]) || null,
        };
        healthMemoryCache.set(emailKey, record);
        return NextResponse.json(record);
      }
    } catch {}

    return NextResponse.json({
      activeCalories: 0,
      stepCount: 0,
      weightKg: null,
      lastSyncedAt: null,
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch health data" }, { status: 500 });
  }
}
