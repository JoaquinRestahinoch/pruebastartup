import { NextRequest, NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    try {
      const res = await fetch(`${API_BASE}/generate-pack`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return NextResponse.json(
          { detail: data?.detail || `Backend error (${res.status})` },
          { status: res.status }
        );
      }

      return NextResponse.json(data);
    } catch {
      clearTimeout(timeout);
      // Backend not available -- return a helpful message instead of a generic network error
      return NextResponse.json(
        {
          detail:
            "El backend de generacion no esta disponible. Configura NEXT_PUBLIC_API_BASE con la URL de tu servidor FastAPI.",
          _fallback: true,
        },
        { status: 503 }
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal proxy error";
    return NextResponse.json({ detail: message }, { status: 500 });
  }
}
