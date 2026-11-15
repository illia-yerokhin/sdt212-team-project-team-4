import { z } from "zod";

/** Limits for gathered context. Proposals from specs/job-context/spec.md (open question). */
export const MAX_SOURCE_CHARS = 15_000;
export const MAX_CONTEXT_CHARS = 30_000;
export const MAX_SOURCE_FILE_BYTES = 200 * 1024;
export const MAX_LIBRARY_SOURCES = 30;
export const MAX_SOURCE_TITLE_CHARS = 120;
export const CONTEXT_WARN_RATIO = 0.8;

export const ALLOWED_FILE_EXTENSIONS = [".txt", ".md"] as const;

/** Fixed id of the virtual, always-redacted CV profile source. */
export const PROFILE_SOURCE_ID = "profile";

export const SourceKindSchema = z.enum(["job_posting", "cv_text", "note", "file"]);
export type SourceKind = z.infer<typeof SourceKindSchema> | "profile";

export const SOURCE_KIND_LABELS: Record<SourceKind, string> = {
  job_posting: "Job posting",
  cv_text: "CV text",
  note: "Note",
  file: "File",
  profile: "CV profile (private-safe)",
};

export const SourceOriginSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paste") }),
  z.object({ type: z.literal("file"), fileName: z.string().min(1).max(255) }),
  z.object({ type: z.literal("url"), url: z.string().url(), host: z.string().min(1) }),
]);
export type SourceOrigin =
  | z.infer<typeof SourceOriginSchema>
  | { type: "cv-creator" };

export const ContextSourceSchema = z.object({
  id: z.string().regex(/^src_[a-z0-9_]+$/),
  kind: SourceKindSchema,
  title: z.string().trim().min(1).max(MAX_SOURCE_TITLE_CHARS),
  origin: SourceOriginSchema,
  text: z.string().min(1).max(MAX_SOURCE_CHARS),
  createdAt: z.number(),
});
export type StoredContextSource = z.infer<typeof ContextSourceSchema>;

/** A source as the UI and tools see it: stored sources plus the virtual profile. */
export interface ContextSource {
  id: string;
  kind: SourceKind;
  title: string;
  origin: SourceOrigin;
  text: string;
  createdAt: number;
}

export interface SourceMeta {
  id: string;
  kind: SourceKind;
  title: string;
  origin: SourceOrigin;
  chars: number;
  createdAt: number;
  attached: boolean;
}

export function toMeta(source: ContextSource, attached: boolean): SourceMeta {
  return {
    id: source.id,
    kind: source.kind,
    title: source.title,
    origin: source.origin,
    chars: source.text.length,
    createdAt: source.createdAt,
    attached,
  };
}

/** What the browser sends to /api/chat for attached sources. */
export const ContextBlockItemSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(MAX_SOURCE_TITLE_CHARS),
  kind: z.enum(["job_posting", "cv_text", "note", "file", "profile"]),
  text: z.string().min(1).max(MAX_SOURCE_CHARS),
});
export type ContextBlockItem = z.infer<typeof ContextBlockItemSchema>;

export const ContextBlockSchema = z
  .array(ContextBlockItemSchema)
  .max(MAX_LIBRARY_SOURCES + 1)
  .refine((items) => items.reduce((n, i) => n + i.text.length, 0) <= MAX_CONTEXT_CHARS, {
    message: `Attached context exceeds ${MAX_CONTEXT_CHARS} characters.`,
  });

export function describeOrigin(origin: SourceOrigin): string {
  switch (origin.type) {
    case "paste":
      return "Pasted";
    case "file":
      return origin.fileName;
    case "url":
      return origin.host;
    case "cv-creator":
      return "CV creator";
  }
}
