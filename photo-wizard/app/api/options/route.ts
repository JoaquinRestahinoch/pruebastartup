import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

const FALLBACK_OPTIONS = {
  environment_types: ["studio", "lifestyle", "outdoor", "indoor", "abstract"],
  scenes_by_type: {
    studio: ["white", "gray", "black", "gradient", "textured"],
    lifestyle: ["living_room", "kitchen", "bedroom", "office", "cafe"],
    outdoor: ["garden", "street", "beach", "forest", "rooftop"],
    indoor: ["showroom", "store", "restaurant", "gym", "spa"],
    abstract: ["geometric", "bokeh", "smoke", "neon", "minimal"],
  },
  chips: [
    "minimal", "vibrant", "luxury", "cozy", "bold",
    "natural", "urban", "retro", "futuristic", "elegant",
  ],
  styles: ["ecommerce", "editorial", "social_media", "catalog", "hero"],
  lightings: [
    "studio_soft", "natural", "dramatic", "golden_hour",
    "neon", "backlit", "flat", "high_contrast",
  ],
  model: {
    genders: ["female", "male", "non_binary"],
    age_ranges: ["18-24", "25-35", "36-50", "50+"],
  },
  _fallback: true,
};

export async function GET() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${API_BASE}/options`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(FALLBACK_OPTIONS);
    }

    return NextResponse.json(data);
  } catch {
    // Backend not available -- return fallback options so the UI works
    return NextResponse.json(FALLBACK_OPTIONS);
  }
}
