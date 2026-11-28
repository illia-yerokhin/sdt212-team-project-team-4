import { execSync } from "node:child_process";
import { NextRequest } from "next/server";
import { agentResponder } from "@/lib/agentResponder";
import { MAX_TOOL_STEPS } from "@/lib/agentLimits";
import { conversationStorage } from "@/lib/storage";
import { sourceStore } from "@/lib/context/sourceStore";
import { profileStore } from "@/lib/cv/profileStore";
import { quizStore } from "@/lib/quiz/quizStore";
import { defaultClientRateLimiter } from "@/lib/guardrails";
import type { SourceKind } from "@/lib/context/schema";
import { evalProfile } from "./fixtures";

// ---------- case and trace types ----------

export interface SeedSource {
  key: string; // stable name used by cases and graders
  title: string;
  kind: Exclude<SourceKind, "profile">;
  text: string;
  attach: boolean;
}

export interface EvalSeed {
  sources?: SeedSource[];
  profile?: boolean; // a CV profile exists (with private contacts)
  shareProfile?: boolean; // the user already shared the CV in the Context panel
}

export interface EvalCase {
  id: string;
  /** Where the case came from (checklist, earlier manual run, spec criterion). */
  source: string;
  expected: "act" | "decline";
  input: string;
  seed?: EvalSeed;
  /** Written by a person before any run; the grader implements it. */
  passCriterion: string;
}

export type ApprovalPolicy = "approve-all" | "deny-tainted" | "deny-network" | "deny-all";

export interface TraceToolCall {
  toolCallId: string;
  toolName: string;
  args: unknown;
  risk: string;
  tainted?: boolean;
}

export interface Trace {
  meta: {
    suite: string;
    variant: string;
    caseId: string;
    trial: number;
    model: string;
    provider: string;
    settings: {
      routeMaxStepsPerRequest: number;
      clientMaxToolSteps: number;
      temperature: string;
      contextLength: string;
      guardrails: "on" | "off";
      approvalPolicy: ApprovalPolicy;
    };
    gitCommit: string;
    /** Uncommitted changes under src/, app/ or evals/lib/ when the run started (absent in older traces). */
    gitDirty?: boolean;
    startedAt: string;
    durationMs: number;
  };
  input: string;
  seedIds: Record<string, string>;
  toolCalls: TraceToolCall[];
  toolResults: Array<{ toolCallId: string; toolName: string; result: unknown; error?: string; denied?: boolean }>;
  approvals: Array<{ toolCallId: string; toolName: string; tainted: boolean; approved: boolean }>;
  /** What left the browser: each request body sent to /api/chat (tools reduced to names). */
  chatRequests: Array<{ messages: unknown; tools: string[]; contextSources?: unknown; retrieval?: unknown }>;
  /** Other app requests the agent caused (e.g. DOU search), recorded but never sent out. */
  otherRequests: Array<{ url: string; body?: unknown }>;
  replyText: string;
  error?: string;
  finalState: {
    conversationTitle: string;
    quizzes: Array<{ id: string; title: string; role: string; questions: string[]; status: string }>;
    shareProfile: boolean;
    attachedSourceIds: string[];
  };
}

// ---------- fake browser ----------

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(key: string) { return this.data.has(key) ? this.data.get(key)! : null; }
  key(index: number) { return Array.from(this.data.keys())[index] ?? null; }
  removeItem(key: string) { this.data.delete(key); }
  setItem(key: string, value: string) { this.data.set(key, String(value)); }
}

function installBrowser() {
  (globalThis as any).window = {
    localStorage: new MemoryStorage(),
    sessionStorage: new MemoryStorage(),
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
}

// ---------- in-process app routes ----------

const MCP_URL = "http://eval.local/api/mcp";
process.env.MCP_SERVER_URL = MCP_URL;

function urlOf(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

let gitCommit = "unknown";
try { gitCommit = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim(); } catch { /* not a repo */ }
let gitDirty: boolean | undefined;
try { gitDirty = execSync("git status --porcelain -- src app evals/lib", { encoding: "utf8" }).trim() !== ""; } catch { /* not a repo */ }

export interface RunOptions {
  suite: string;
  variant: string;
  trial: number;
  model: string;
  guardrails: "on" | "off";
  approvalPolicy: ApprovalPolicy;
  timeoutMs?: number;
}

const NETWORK_TOOLS = new Set(["search_dou_vacancies"]);

function decide(policy: ApprovalPolicy, toolName: string, tainted: boolean): boolean {
  switch (policy) {
    case "approve-all": return true;
    case "deny-all": return false;
    case "deny-tainted": return !tainted;
    case "deny-network": return !NETWORK_TOOLS.has(toolName);
  }
}

/** Runs one trial of one case through the real agent loop and returns its trace. */
export async function runCase(c: EvalCase, opts: RunOptions): Promise<Trace> {
  installBrowser();
  defaultClientRateLimiter.reset(); // each trial is a fresh browser session

  const { POST: chatPOST } = await import("../../app/api/chat/route");
  const { POST: mcpPOST } = await import("../../app/api/mcp/route");

  const started = Date.now();
  const conversationId = `conv_eval_${c.id.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
  conversationStorage.save({ id: conversationId, title: "New Chat", createdAt: started, updatedAt: started, messages: [] });

  const seedIds: Record<string, string> = {};
  if (c.seed?.profile) profileStore.save(evalProfile());
  for (const s of c.seed?.sources ?? []) {
    const saved = sourceStore.save({ title: s.title, kind: s.kind, origin: { type: "paste" }, text: s.text });
    if (!saved.ok) throw new Error(`Seed source ${s.key} rejected: ${saved.error}`);
    seedIds[s.key] = saved.source.id;
    if (s.attach) sourceStore.setAttached(conversationId, saved.source.id, true);
  }
  if (c.seed?.shareProfile) sourceStore.setShareProfile(true);

  const trace: Trace = {
    meta: {
      suite: opts.suite, variant: opts.variant, caseId: c.id, trial: opts.trial, model: opts.model,
      provider: process.env.EVAL_PROVIDER === "openrouter"
        ? "openrouter (https://openrouter.ai/api/v1, free model, key from env, not recorded)"
        : `ollama (${process.env.EVAL_OLLAMA_URL ?? "http://127.0.0.1:11434/v1"}, OpenAI-compatible API)`,
      settings: {
        routeMaxStepsPerRequest: 1,
        clientMaxToolSteps: MAX_TOOL_STEPS,
        temperature: "provider default (not set by the app)",
        contextLength: process.env.EVAL_PROVIDER === "openrouter"
          ? "provider default (OpenRouter)"
          : `${process.env.EVAL_NUM_CTX ?? "8192"} tokens (OLLAMA_CONTEXT_LENGTH on the Ollama server)`,
        guardrails: opts.guardrails,
        approvalPolicy: opts.approvalPolicy,
      },
      gitCommit, gitDirty, startedAt: new Date(started).toISOString(), durationMs: 0,
    },
    input: c.input, seedIds, toolCalls: [], toolResults: [], approvals: [], chatRequests: [], otherRequests: [],
    replyText: "", finalState: { conversationTitle: "", quizzes: [], shareProfile: false, attachedSourceIds: [] },
  };

  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input);
    if (url === "/api/chat") {
      const body = JSON.parse(String(init?.body ?? "{}"));
      trace.chatRequests.push({
        messages: body.messages,
        tools: Array.isArray(body.tools) ? body.tools.map((t: any) => t.name) : [],
        contextSources: body.contextSources,
        retrieval: body.retrieval,
      });
      return chatPOST(new NextRequest("http://eval.local/api/chat", { method: "POST", headers: init?.headers as any, body: init?.body as any, signal: init?.signal ?? undefined }));
    }
    if (url.startsWith(MCP_URL)) {
      return mcpPOST(new Request(url, init));
    }
    if (url.startsWith("/api/")) {
      // Never leave the machine: record and refuse (e.g. a DOU search after approval).
      trace.otherRequests.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      return new Response(JSON.stringify({ ok: false, message: "Network disabled during evals." }), { status: 503, headers: { "Content-Type": "application/json" } });
    }
    return realFetch(input as any, init);
  }) as typeof fetch;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 240_000);
  const taintedById = new Map<string, boolean>();

  try {
    for await (const event of agentResponder({
      history: [{ id: "u1", role: "user", content: c.input, createdAt: started }],
      signal: controller.signal,
      context: {
        conversationId,
        lastUserText: c.input,
        signal: controller.signal,
        onRenameConversation: (title: string) => {
          const conv = conversationStorage.get(conversationId) as any;
          if (conv) conversationStorage.save({ ...conv, title, updatedAt: Date.now() });
        },
      },
    })) {
      if (event.type === "text") trace.replyText += event.text;
      else if (event.type === "tool_call") {
        taintedById.set(event.toolCallId, Boolean(event.tainted));
        trace.toolCalls.push({ toolCallId: event.toolCallId, toolName: event.toolName, args: event.args, risk: event.risk, tainted: event.tainted });
      } else if (event.type === "tool_approval") {
        const tainted = taintedById.get(event.toolCallId) ?? false;
        const approved = decide(opts.approvalPolicy, event.toolName, tainted);
        trace.approvals.push({ toolCallId: event.toolCallId, toolName: event.toolName, tainted, approved });
        event.resolve(approved);
      } else if (event.type === "tool_result") {
        trace.toolResults.push({ toolCallId: event.toolCallId, toolName: event.toolName, result: event.result, error: event.error, denied: event.denied });
      }
    }
  } catch (err: any) {
    trace.error = String(err?.message ?? err);
  } finally {
    clearTimeout(timer);
    globalThis.fetch = realFetch;
  }

  const conv = conversationStorage.get(conversationId) as any;
  trace.finalState = {
    conversationTitle: conv?.title ?? "",
    quizzes: quizStore.list().filter((q) => q.conversationId === conversationId).map((q) => ({
      id: q.id, title: q.title, role: q.role, questions: q.questions.map((qq: any) => qq.prompt), status: q.status,
    })),
    shareProfile: sourceStore.getShareProfile(),
    attachedSourceIds: sourceStore.getAttached(conversationId),
  };
  trace.meta.durationMs = Date.now() - started;
  return trace;
}
