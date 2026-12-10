import { NextResponse } from "next/server";
import { getSheetsClient, SPREADSHEET_ID, ensureUserSheetTab } from "@/lib/sheets";

// POST: Save a new meal to the user's isolated Google Sheet table
export async function POST(req: Request) {
  try {
    const meal = await req.json();
    const sheets = await getSheetsClient();
    const tabName = await ensureUserSheetTab(sheets, "Meals", meal.userEmail);

    const row = [
      meal.id || Date.now().toString(),
      meal.timestamp || new Date().toISOString(),
      meal.foodName,
      meal.calories,
      meal.protein,
      meal.carbs,
      meal.fat,
      meal.fiber || 0,
      meal.sugar || 0,
      meal.notes || "",
      meal.userEmail || "",
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: `${tabName}!A:K`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [row],
      },
    });

    return NextResponse.json({ success: true, tab: tabName });
  } catch (error) {
    console.error("Error saving to Google Sheets:", error);
    return NextResponse.json({ error: "Failed to save meal to Google Sheets" }, { status: 500 });
  }
}

// GET: Fetch meals exclusively from the user's isolated database table
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userEmail = searchParams.get("userEmail");

    const sheets = await getSheetsClient();
    const tabName = await ensureUserSheetTab(sheets, "Meals", userEmail);

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${tabName}!A:K`,
    });

    const rows = response.data.values || [];

    // Skip header row (Row 1)
    const meals = rows.slice(1).map((row) => ({
      id: row[0],
      timestamp: row[1],
      food: row[2] || "",
      calories: Number(row[3]) || 0,
      protein: Number(row[4]) || 0,
      carbs: Number(row[5]) || 0,
      fat: Number(row[6]) || 0,
      fiber: Number(row[7]) || 0,
      sugar: Number(row[8]) || 0,
      notes: row[9] || "",
      userEmail: row[10] || "",
    }));

    return NextResponse.json(meals);
  } catch (error) {
    console.error("Error reading from Google Sheets:", error);
    return NextResponse.json({ error: "Failed to fetch meals" }, { status: 500 });
  }
}

// DELETE: Remove a meal by ID from the user's Google Sheet
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const userEmail = searchParams.get("userEmail");

    if (!id || !userEmail) {
      return NextResponse.json({ error: "Missing id or userEmail" }, { status: 400 });
    }

    const sheets = await getSheetsClient();
    const tabName = await ensureUserSheetTab(sheets, "Meals", userEmail);

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: `${tabName}!A:K`,
    });

    const rows = response.data.values || [];
    const rowIndex = rows.findIndex((row) => row[0] === id);

    if (rowIndex > 0) {
      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: `${tabName}!A${rowIndex + 1}:K${rowIndex + 1}`,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting meal from Google Sheets:", error);
    return NextResponse.json({ error: "Failed to delete meal from Google Sheets" }, { status: 500 });
  }
}