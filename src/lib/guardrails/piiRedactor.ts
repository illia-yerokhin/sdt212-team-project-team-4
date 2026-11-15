import { Profile } from "../cv/schema";
import { redactProfile, restorePlaceholders } from "../cv/redact";

export interface FreeTextRedactionResult {
  redactedText: string;
  mapping: Record<string, string>;
}

const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
// Matches international and local phone formats (+380 50 123 4567, (050) 123-45-67, +1-555-123-4567) while ignoring 4-digit year ranges
const PHONE_REGEX = /(?:\+\d{1,3}|\b0\d{1,2})[\s.-]*\(?\d{2,3}\)?[\s.-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}\b/g;

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function redactFreeText(
  text: string,
  profile?: Profile | null
): FreeTextRedactionResult {
  if (!text) {
    return { redactedText: text, mapping: {} };
  }

  const mapping: Record<string, string> = {};
  const valueToPlaceholder = new Map<string, string>();
  let redactedText = text;

  // 1. Seed mapping from profile's private fields if available
  if (profile) {
    const profileRedaction = redactProfile(profile);
    for (const [placeholder, originalValue] of Object.entries(profileRedaction.mapping)) {
      const cleanVal = originalValue.trim();
      if (cleanVal.length >= 2) {
        mapping[placeholder] = cleanVal;
        valueToPlaceholder.set(cleanVal.toLowerCase(), placeholder);

        const escaped = escapeRegExp(cleanVal);
        const boundaryRegex = new RegExp(
          `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`,
          "giu"
        );
        redactedText = redactedText.replace(boundaryRegex, placeholder);
      }
    }
  }

  let emailCounter = 1;
  let phoneCounter = 1;

  // 2. Redact email addresses
  redactedText = redactedText.replace(EMAIL_REGEX, (match) => {
    const lower = match.toLowerCase();
    if (valueToPlaceholder.has(lower)) {
      return valueToPlaceholder.get(lower)!;
    }
    let placeholder = `{email_${emailCounter++}}`;
    while (mapping[placeholder]) {
      placeholder = `{email_${emailCounter++}}`;
    }
    valueToPlaceholder.set(lower, placeholder);
    mapping[placeholder] = match;
    return placeholder;
  });

  // 3. Redact phone numbers
  redactedText = redactedText.replace(PHONE_REGEX, (match) => {
    const trimmed = match.trim();
    const digitsOnly = trimmed.replace(/\D/g, "");
    if (digitsOnly.length < 9 || digitsOnly.length > 15) {
      return match;
    }
    const lower = trimmed.toLowerCase();
    if (valueToPlaceholder.has(lower)) {
      return valueToPlaceholder.get(lower)!;
    }
    let placeholder = `{phone_${phoneCounter++}}`;
    while (mapping[placeholder]) {
      placeholder = `{phone_${phoneCounter++}}`;
    }
    valueToPlaceholder.set(lower, placeholder);
    mapping[placeholder] = trimmed;
    return placeholder;
  });

  return { redactedText, mapping };
}

export function restoreFreeText(
  text: string,
  mapping: Record<string, string>
): string {
  return restorePlaceholders(text, mapping);
}
