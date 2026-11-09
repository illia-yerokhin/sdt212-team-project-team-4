import { NextRequest, NextResponse } from "next/server";
import { mapProviderError } from "@/lib/errors";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json(
        { ok: false, error: "Missing Authorization header" },
        { status: 401 }
      );
    }

    const key = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!key) {
      return NextResponse.json(
        { ok: false, error: "Empty API key provided" },
        { status: 401 }
      );
    }

    // Call OpenRouter key inspection endpoint
    const response = await fetch("https://openrouter.ai/api/v1/auth/key", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${key}`,
      },
    });

    if (!response.ok) {
      const err = mapProviderError(response.status, key);
      return NextResponse.json(
        {
          ok: false,
          kind: err.kind,
          message: err.message,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({
      ok: true,
      label: data?.data?.label ?? "OpenRouter Key",
      limit: data?.data?.limit ?? null,
      usage: data?.data?.usage ?? null,
    });
  } catch (error: any) {
    const err = mapProviderError(error);
    return NextResponse.json(
      {
        ok: false,
        kind: err.kind,
        message: err.message,
      },
      { status: 500 }
    );
  }
}
