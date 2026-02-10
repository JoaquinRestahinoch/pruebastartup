import { NextRequest, NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const backendForm = new FormData();

    const file = formData.get("file");
    if (file && file instanceof Blob) {
      backendForm.append("file", file);
    }

    const file2 = formData.get("file2");
    if (file2 && file2 instanceof Blob) {
      backendForm.append("file2", file2);
    }

    const productType = formData.get("product_type");
    if (productType) backendForm.append("product_type", productType.toString());

    const aesthetic = formData.get("aesthetic");
    if (aesthetic) backendForm.append("aesthetic", aesthetic.toString());

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    let res: Response;
    try {
      res = await fetch(`${API_BASE}/upload-product`, {
        method: "POST",
        body: backendForm,
        signal: controller.signal,
      });
    } catch (fetchErr: any) {
      clearTimeout(timeout);
      if (fetchErr?.name === "AbortError") {
        return NextResponse.json(
          { ok: false, detail: "Timeout: el backend tardo demasiado (30s)." },
          { status: 504 }
        );
      }
      return NextResponse.json(
        {
          ok: false,
          detail: `No se pudo conectar al backend (${API_BASE}). Asegurate de que este corriendo.`,
        },
        { status: 502 }
      );
    } finally {
      clearTimeout(timeout);
    }

    const contentType = res.headers.get("content-type") || "";
    let data: any = {};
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
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, detail: err?.message || "Internal proxy error" },
      { status: 500 }
    );
  }
}
