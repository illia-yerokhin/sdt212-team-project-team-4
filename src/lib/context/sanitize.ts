/**
 * Normalises gathered text before it is stored or sent to a model.
 * Removes HTML (with script/style bodies), control and zero-width characters,
 * and collapses whitespace. The result is plain text; it is still untrusted.
 */

const BLOCK_WITH_BODY = /<(head|script|style|noscript|template|iframe|object|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
// <!doctype …>, <![CDATA[ … ]]> and other declarations.
const DECLARATION = /<![\s\S]*?>/g;
const BLOCK_BREAK_TAGS = /<\/?(p|div|br|li|ul|ol|h[1-6]|tr|section|article|header|footer)\b[^>]*>/gi;
const ANY_TAG = /<\/?[a-z][a-z0-9-]*\b[^>]*>/gi;
// C0/C1 control characters except tab (\u0009) and newline (\u000A).
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// Zero-width and bidi-control characters often used to hide text.
const INVISIBLE_CHARS = /[​-‏‪-‮⁠-⁤⁦-⁩﻿­]/g;

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d{1,6});/g, (_, d) => safeFromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, h) => safeFromCodePoint(parseInt(h, 16)));
}

function safeFromCodePoint(cp: number): string {
  if (!Number.isFinite(cp) || cp < 0x20 || cp > 0x10ffff) return "";
  try {
    return String.fromCodePoint(cp);
  } catch {
    return "";
  }
}

/** Heuristic: does the text look like HTML markup rather than plain prose? */
export function looksLikeHtml(text: string): boolean {
  return /<(html|body|div|p|span|script|style|br|li|a)\b[^>]*>/i.test(text);
}

export function sanitizeSourceText(raw: string): string {
  if (!raw) return "";
  let text = raw.replace(/\r\n?/g, "\n");

  if (looksLikeHtml(text)) {
    text = text
      .replace(HTML_COMMENT, "")
      .replace(DECLARATION, "")
      .replace(BLOCK_WITH_BODY, "")
      .replace(BLOCK_BREAK_TAGS, "\n")
      .replace(ANY_TAG, "");
    text = decodeBasicEntities(text);
    // Entities may decode back into tags; strip once more.
    text = text.replace(BLOCK_WITH_BODY, "").replace(ANY_TAG, "");
  }

  text = text
    .normalize("NFKC")
    .replace(INVISIBLE_CHARS, "")
    .replace(CONTROL_CHARS, "")
    .replace(/\t/g, " ")
    .replace(/[  ]{2,}/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n");

  return text.trim();
}
