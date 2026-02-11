import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

const SHOT_HINTS = [
  "Front-facing hero shot, eye-level, centered",
  "45-degree angle, slight top-down",
  "Close-up detail shot, shallow depth of field",
  "Side profile, dramatic lighting",
  "Wide environmental shot with context",
];

function buildFallbackImages() {
  const W = 800;
  const H = 800;

  return SHOT_HINTS.map((hint, i) => {
    const id = `demo_${crypto.randomUUID().slice(0, 8)}`;
    const role = i === 0 ? "hero" : "match";
    // Use a deterministic placeholder with a unique color per shot
    const hue = (i * 72) % 360;
    const placeholderUrl = `https://placehold.co/${W}x${H}/${hslToHex(hue, 30, 25)}/${hslToHex(hue, 30, 75)}?text=Demo+Shot+${i + 1}`;

    return {
      image_id: id,
      view_url: placeholderUrl,
      prompt_used: `[DEMO] ${hint} — backend not connected`,
      role,
      index: i,
      qc: { passed: true, demo: true },
      attempts: 1,
      shot_hint: hint,
    };
  });
}

/** Simple HSL (s & l in 0-100) to hex converter for placeholder colours */
function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `${f(0)}${f(8)}${f(4)}`;
}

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
      // Backend not available -- return demo placeholder images so the UI flow works end-to-end
      return NextResponse.json({
        images: buildFallbackImages(),
        _fallback: true,
      });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal proxy error";
    return NextResponse.json({ detail: message }, { status: 500 });
  }
}
