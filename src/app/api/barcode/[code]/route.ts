import { NextRequest, NextResponse } from "next/server";
import type { NutritionEstimate } from "@/types";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const barcode = code?.trim();

  if (!barcode || !/^\d{6,14}$/.test(barcode)) {
    return NextResponse.json(
      { error: "Invalid barcode. Please provide a 6 to 14 digit UPC/EAN code." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`, {
      headers: {
        "User-Agent": "AuraMeal-FoodTracker/2.0 (contact: support@aurameal.app)",
      },
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Product not found in barcode database." }, { status: 404 });
    }

    const data = await res.json();
    if (data.status !== 1 || !data.product) {
      return NextResponse.json(
        { error: `No nutrition data found for barcode ${barcode}. Try scanning or describing instead.` },
        { status: 404 }
      );
    }

    const p = data.product;
    const n = p.nutriments || {};

    // Prefer serving values if available, otherwise 100g
    const hasServing = typeof n["energy-kcal_serving"] === "number" && n["energy-kcal_serving"] > 0;
    const calories = Math.round(hasServing ? n["energy-kcal_serving"] : (n["energy-kcal_100g"] || n["energy-kcal"] || 0));
    const protein = +(hasServing ? n.proteins_serving : (n.proteins_100g || n.proteins || 0)).toFixed(1);
    const carbs = +(hasServing ? n.carbohydrates_serving : (n.carbohydrates_100g || n.carbohydrates || 0)).toFixed(1);
    const fat = +(hasServing ? n.fat_serving : (n.fat_100g || n.fat || 0)).toFixed(1);
    const fiber = +(hasServing ? n.fiber_serving : (n.fiber_100g || n.fiber || 0)).toFixed(1);
    const sugar = +(hasServing ? n.sugars_serving : (n.sugars_100g || n.sugars || 0)).toFixed(1);

    const brand = p.brands ? ` (${p.brands})` : "";
    const foodName = (p.product_name || "Packaged Food").slice(0, 80) + brand;
    const servingInfo = p.serving_size ? `Serving size: ${p.serving_size}. ` : "Per 100g. ";

    const estimate: NutritionEstimate = {
      food: foodName,
      calories,
      protein,
      carbs,
      fat,
      fiber,
      sugar,
      confidence: 98, // Barcodes from manufacturer databases are high confidence
      notes: `${servingInfo}Verified manufacturer data.`,
    };

    return NextResponse.json({
      ...estimate,
      imageUrl: p.image_front_url || p.image_url || undefined,
    });
  } catch (error) {
    console.error("Barcode lookup error:", error);
    return NextResponse.json(
      { error: "Failed to connect to barcode nutrition service." },
      { status: 500 }
    );
  }
}
