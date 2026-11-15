import { NextRequest, NextResponse } from "next/server";
import { DouError, searchDou } from "@/lib/jobSources/dou";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    const requestHost = request.headers.get("host") ?? request.nextUrl.host;
    if (origin) {
      let sameOrigin = false;
      try { const source = new URL(origin); sameOrigin = ["http:", "https:"].includes(source.protocol) && source.host === requestHost; } catch { /* Reject malformed origins. */ }
      if (!sameOrigin) return NextResponse.json({ error: "Cross-origin requests are not allowed." }, { status: 403 });
    }
    const body = await request.text();
    if (new TextEncoder().encode(body).length > 2048) return NextResponse.json({ error: "Search request is too large." }, { status: 413 });
    let input: unknown;
    try { input = JSON.parse(body); }
    catch { return NextResponse.json({ error: "Invalid JSON search request." }, { status: 400 }); }
    return NextResponse.json(await searchDou(input, request.signal), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof DouError) return NextResponse.json({ code: error.code, error: error.message }, { status: error.status });
    return NextResponse.json({ code: "unavailable", error: "DOU search is unavailable. Please try again later." }, { status: 502 });
  }
}
