/**
 * Turns the CV reference IDs a career-skill answer cites (e.g.
 * `cv.sections[1].entries[0].title`) into readable evidence chips. Pure functions:
 * the chat keeps only the evidence the answer actually cited, and renders each
 * cited CV entry as a chip that opens the exact text that was used.
 */

export interface CvEvidence {
  ref: string;
  label: string;
  text: string;
}

export interface EvidenceGroup {
  /** e.g. "cv.sections[1].entries[0]" or "cv.summary" */
  key: string;
  section: string;
  entry: string;
  fields: Array<{ name: string; ref: string; text: string }>;
}

export const EVIDENCE_HREF_PREFIX = "#cv-evidence:";

const FIELD = "(?:title|organization|location|startDate|endDate|description)";
const REF = `cv\\.(?:summary|sections\\[\\d+\\]\\.entries\\[\\d+\\]\\.${FIELD})`;
const REF_RE = new RegExp(REF, "g");
// A run: optional "CV:" prefix, refs (optionally in backticks) joined by &, "and" or commas,
// optionally followed by the quoted text the model repeated, e.g. ("Bachelor of …").
const RUN_RE = new RegExp(
  `(?:CV:\\s*)?\`?${REF}\`?(?:\\s*(?:&|,|and)\\s*\`?${REF}\`?)*(?:\\s*\\((?:“[^”]{0,300}”|"[^"]{0,300}")\\))?`,
  "g",
);

const FIELD_NAMES: Record<string, string> = {
  title: "Title",
  organization: "Organization",
  location: "Location",
  startDate: "Start date",
  endDate: "End date",
  description: "Description",
};

function groupKeyOf(ref: string): string {
  return ref === "cv.summary" ? ref : ref.replace(/\.[a-zA-Z]+$/, "");
}

/** Evidence items whose reference appears in the answer text. */
export function citedEvidence(content: string, evidence: CvEvidence[]): CvEvidence[] {
  const cited = new Set(content.match(REF_RE) ?? []);
  return evidence.filter((item) => cited.has(item.ref));
}

/** Groups the given references by CV entry, with readable section and entry names. */
export function describeEvidence(refs: string[], evidence: CvEvidence[]): EvidenceGroup[] {
  const byRef = new Map(evidence.map((item) => [item.ref, item]));
  const groups = new Map<string, EvidenceGroup>();
  for (const ref of refs) {
    const item = byRef.get(ref);
    if (!item) continue;
    const key = groupKeyOf(ref);
    let group = groups.get(key);
    if (!group) {
      if (key === "cv.summary") {
        group = { key, section: "Professional summary", entry: "", fields: [] };
      } else {
        const section = item.label.split(" / ")[0]?.trim() || "CV";
        const title = byRef.get(`${key}.title`)?.text ?? byRef.get(`${key}.organization`)?.text ?? item.text;
        group = { key, section, entry: title.length > 80 ? `${title.slice(0, 77)}…` : title, fields: [] };
      }
      groups.set(key, group);
    }
    const fieldKey = ref === "cv.summary" ? "summary" : ref.slice(ref.lastIndexOf(".") + 1);
    if (!group.fields.some((f) => f.ref === ref)) {
      group.fields.push({ name: FIELD_NAMES[fieldKey] ?? "Summary", ref, text: item.text });
    }
  }
  return [...groups.values()];
}

function escapeLinkText(text: string): string {
  return text.replace(/[[\]\\|*_`]/g, (c) => `\\${c}`);
}

/**
 * Replaces runs of known CV references in Markdown with links that the chat renders
 * as evidence chips (one per CV entry). Unknown references are left as they are.
 */
export function linkEvidenceRefs(markdown: string, evidence: CvEvidence[]): string {
  if (!evidence.length) return markdown;
  const known = new Set(evidence.map((item) => item.ref));
  return markdown.replace(RUN_RE, (run) => {
    const refs = (run.match(REF_RE) ?? []).filter((ref) => known.has(ref));
    if (!refs.length) return run;
    const groups = describeEvidence(refs, evidence);
    return groups
      .map((g) => {
        const label = g.entry ? `${g.section} · ${g.entry}` : g.section;
        return `[${escapeLinkText(label)}](${EVIDENCE_HREF_PREFIX}${encodeURIComponent(g.fields.map((f) => f.ref).join(","))})`;
      })
      .join(" ");
  });
}

/** The references encoded in an evidence link, or null for any other link. */
export function refsFromEvidenceHref(href: string | undefined): string[] | null {
  if (!href?.startsWith(EVIDENCE_HREF_PREFIX)) return null;
  let list: string;
  try { list = decodeURIComponent(href.slice(EVIDENCE_HREF_PREFIX.length)); } catch { return []; }
  return list.split(",").filter((ref) => new RegExp(`^${REF}$`).test(ref));
}
