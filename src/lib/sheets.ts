import { google } from "googleapis";

export async function getSheetsClient() {
    const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");

    const auth = new google.auth.GoogleAuth({
        credentials: {
            client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
            private_key: privateKey,
        },
        scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });

    const client = await auth.getClient();

    // @ts-ignore
    return google.sheets({ version: "v4", auth: client });
}

export const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;

/**
 * Ensures a dedicated per-user tab/table exists in the Google Spreadsheet.
 * Gives each logged in account their own isolated database worksheet!
 */
export async function ensureUserSheetTab(
    sheets: any,
    baseName: "Meals" | "Weight" | "Health",
    userEmail?: string | null
): Promise<string> {
    if (!userEmail || userEmail === "guest_user") {
        return baseName;
    }

    const cleanEmail = userEmail.split("@")[0].replace(/[^a-zA-Z0-9]/g, "_");
    const tabName = `${baseName}_${cleanEmail}`;

    try {
        const meta = await sheets.spreadsheets.get({
            spreadsheetId: SPREADSHEET_ID,
        });

        const sheetExists = meta.data.sheets?.some(
            (s: any) => s.properties?.title === tabName
        );

        if (!sheetExists) {
            // Dynamically add a new isolated worksheet tab for this specific user account
            await sheets.spreadsheets.batchUpdate({
                spreadsheetId: SPREADSHEET_ID,
                requestBody: {
                    requests: [
                        {
                            addSheet: {
                                properties: {
                                    title: tabName,
                                },
                            },
                        },
                    ],
                },
            });

            // Write header row
            const headers = baseName === "Meals"
                ? [["id", "timestamp", "foodName", "calories", "protein", "carbs", "fat", "fiber", "sugar", "notes", "userEmail"]]
                : baseName === "Weight"
                ? [["id", "date", "weightKg", "bmi", "userEmail"]]
                : [["timestamp", "date", "activeCalories", "stepCount", "weightKg", "userEmail"]];

            await sheets.spreadsheets.values.update({
                spreadsheetId: SPREADSHEET_ID,
                range: `${tabName}!A1`,
                valueInputOption: "USER_ENTERED",
                requestBody: { values: headers },
            });
        }

        return tabName;
    } catch (error) {
        console.error(`Error ensuring sheet tab ${tabName}:`, error);
        return baseName; // Fallback to default base tab if tab creation fails
    }
}