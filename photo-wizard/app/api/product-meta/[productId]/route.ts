import { NextRequest, NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

function buildFallbackMeta(productId: string) {
  return {
    meta: {
      prefill_custom_text: "",
      auto_product_desc: {
        title_short: "Producto",
        category_guess: "general",
        product_description_long: "",
        key_visual_features: [],
        materials: [],
        colors: [],
        finish_texture: [],
        prompt_boosters: [],
      },
      recommended_config: {
        environment: {
          type: "studio",
          scene: "white",
          chips: ["minimal"],
        },
        style: "ecommerce",
        lighting: "studio_soft",
      },
    },
    product_id: productId,
    _fallback: true,
  };
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${API_BASE}/product-meta/${productId}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(buildFallbackMeta(productId));
    }

    return NextResponse.json(data);
  } catch {
    // Backend not available -- return fallback meta so the UI works
    return NextResponse.json(buildFallbackMeta(productId));
  }
}
