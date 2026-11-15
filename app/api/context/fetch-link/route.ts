import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchJobPosting } from "@/lib/context/fetchJobPosting";

export const runtime = "nodejs";

/**
 * User-initiated "Add link" fetch (job-context T9). The click on "Fetch" is the
 * approval; the result is shown for review before anything is saved. Same
 * implementation as the `fetch_job_posting` MCP tool. No API key is involved and
 * the URL is not logged.
 */
const BodySchema = z.object({ url: z.string().min(1).max(2048) });
const MAX_BODY_BYTES = 4096;

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "Request body is too large." }, { status: 413 });
  }
  let parsed: z.infer<typeof BodySchema>;
  try {
    const res = BodySchema.safeParse(JSON.parse(raw));
    if (!res.success) return NextResponse.json({ ok: false, error: "Send a link to fetch." }, { status: 400 });
    parsed = res.data;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON in request body." }, { status: 400 });
  }

  const result = await fetchJobPosting(parsed.url);
  if (!result.ok) {
    return NextResponse.json(result, { status: 422 });
  }
  return NextResponse.json(result);
}
