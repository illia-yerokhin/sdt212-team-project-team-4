import { NextRequest, NextResponse } from "next/server";
import { getOpenRouterProvider, getCustomProvider } from "@/lib/provider";
import { DEFAULT_CONNECTION } from "@/lib/providerConfig";
import { ProviderConnectionError } from "@/lib/providerTransport";
import { MAX_BODY_BYTES } from "@/lib/agentLimits";
import { mapProviderError } from "@/lib/errors";
import { EvaluationRequestSchema } from "@/lib/quiz/schema";
import { evaluateQuiz } from "@/lib/quiz/evaluate";

/**
 * Stateless quiz grading. Like /api/chat: the user's key comes in the header and is
 * used only for this request; nothing is stored or logged except technical data.
 * The body holds only the quiz, the answers and an optional redacted source summary.
 */
export async function POST(req: NextRequest) {
  let userKey = "";
  let custom = false;
  try {
    userKey = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!userKey) {
      return NextResponse.json({ ok: false, error: "Missing API key. Please provide an OpenRouter API key in Settings." }, { status: 401 });
    }

    const contentLength = Number(req.headers.get("content-length") ?? 0);
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false, error: `Request body exceeds ${MAX_BODY_BYTES} bytes.` }, { status: 413 });
    }
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json({ ok: false, error: `Request body exceeds ${MAX_BODY_BYTES} bytes.` }, { status: 413 });
    }

    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ ok: false, error: "Invalid JSON in request body." }, { status: 400 });
    }

    const parsed = EvaluationRequestSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json(
        { ok: false, error: `Invalid quiz submission (${issue?.path.join(".") || "body"}): ${issue?.message ?? "validation failed"}` },
        { status: 400 }
      );
    }
    const data = parsed.data;
    const questionIds = new Set(data.quiz.questions.map((q) => q.id));
    if (data.answers.some((a) => !questionIds.has(a.questionId))) {
      return NextResponse.json({ ok: false, error: "Answers refer to unknown questions." }, { status: 400 });
    }

    const connection = data.connection ?? DEFAULT_CONNECTION;
    custom = connection.kind === "custom";
    if (custom && !data.model?.trim()) return NextResponse.json({ ok: false, error: "Enter a model ID for the custom API." }, { status: 400 });
    const model = connection.kind === "custom"
      ? getCustomProvider(userKey, connection).chat(data.model!)
      : getOpenRouterProvider(userKey)(data.model ?? "google/gemma-4-31b-it:free");
    const outcome = await evaluateQuiz(model, data);

    if (!outcome.ok) {
      return NextResponse.json(
        {
          ok: false,
          kind: "general_error",
          message: "The model did not return a valid evaluation. Retry, or choose another model in Settings.",
        },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, result: outcome.result, mode: outcome.mode });
  } catch (error: any) {
    const mapped = mapProviderError(error, userKey, custom);
    if (error instanceof ProviderConnectionError) mapped.message = error.message;
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Quiz evaluation error:", custom ? { statusCode: error?.statusCode ?? 500 } : userKey ? msg.split(userKey).join("[REDACTED]") : msg);
    const status = typeof error?.statusCode === "number" ? error.statusCode : 500;
    return NextResponse.json(
      { ok: false, kind: mapped.kind, message: mapped.message, isKeyError: mapped.isKeyError },
      { status: status >= 400 && status < 600 ? status : 500 }
    );
  }
}
