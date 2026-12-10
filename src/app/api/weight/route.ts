import { NextResponse } from "next/server";
import { getSheetsClient, SPREADSHEET_ID, ensureUserSheetTab } from "@/lib/sheets";

// POST: Save a new weight entry to the user's isolated database tab
export async function POST(req: Request) {
  try {
    const entry = await req.json();
    const sheets = await getSheetsClient();
    const tabName = await ensureUserSheetTab(sheets, "Weight", entry.userEmail);

    const row = [
      entry.id || Date.now().toString(),
      entry.date || new Date().toISOString().split("T")[0],
      entry.weightKg,
      entry.bmi || "",
      entry.userEmail || "",
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `${tabName}!A:E`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [row],
      },
    });

    return NextResponse.json({ success: true, tab: tabName });
  } catch (error) {
    console.error("Error saving weight to Google Sheets:", error);
    return NextResponse.json({ error: "Failed to save weight to Google Sheets" }, { status: 500 });
  }
}

// GET: Fetch weight entries exclusively from the user's isolated database tab
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userEmail = searchParams.get("userEmail");

    const sheets = await getSheetsClient();
    const tabName = await ensureUserSheetTab(sheets, "Weight", userEmail);

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${tabName}!A:E`,
    });

    const rows = response.data.values || [];

    const entries = rows.slice(1).map((row) => ({
      id: row[0],
      date: row[1],
      weightKg: Number(row[2]) || 0,
      bmi: row[3] ? Number(row[3]) : undefined,
      userEmail: row[4] || "",
    }));

    return NextResponse.json(entries);
  } catch (error) {
    console.error("Error reading weight from Google Sheets:", error);
    return NextResponse.json({ error: "Failed to fetch weight entries" }, { status: 500 });
  }
}
