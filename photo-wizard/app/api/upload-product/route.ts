import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const file = formData.get("file");
    const file2 = formData.get("file2");
    const productType = formData.get("product_type");
    const aesthetic = formData.get("aesthetic");

    // Try the real backend first
    const backendForm = new FormData();
    if (file && file instanceof Blob) backendForm.append("file", file);
    if (file2 && file2 instanceof Blob) backendForm.append("file2", file2);
    if (productType) backendForm.append("product_type", productType.toString());
    if (aesthetic) backendForm.append("aesthetic", aesthetic.toString());

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(`${API_BASE}/upload-product`, {
        method: "POST",
        body: backendForm,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const contentType = res.headers.get("content-type") || "";
      let data: Record<string, unknown> = {};
      if (contentType.includes("application/json")) {
        data = await res.json().catch(() => ({}));
      } else {
        const txt = await res.text().catch(() => "");
        data = { detail: txt || "Non-JSON response from backend" };
      }

      if (!res.ok) {
        return NextResponse.json(
          { ok: false, detail: data?.detail || `Backend error (${res.status})` },
          { status: res.status }
        );
      }

      return NextResponse.json({
        ok: true,
        product_id: data?.product_id,
        has_secondary: !!data?.has_secondary,
      });
    } catch {
      clearTimeout(timeout);
      // Backend not available -- generate a local product_id so the flow continues
      const productId = `local_${crypto.randomUUID().slice(0, 8)}`;
      return NextResponse.json({
        ok: true,
        product_id: productId,
        has_secondary: !!(file2 && file2 instanceof Blob),
        _fallback: true,
      });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal proxy error";
    return NextResponse.json(
      { ok: false, detail: message },
      { status: 500 }
    );
  }
}
