import { Profile, ProfileSchema } from "./schema";

export const MAX_IMPORT_SIZE_BYTES = 1024 * 1024; // 1 MB limit

export function sanitizeJsonObject(obj: any): any {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeJsonObject);
  }

  const cleanObj: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      continue;
    }
    cleanObj[key] = sanitizeJsonObject(obj[key]);
  }
  return cleanObj;
}

export function validateAndParseImportedJson(rawContent: string): {
  success: boolean;
  profile?: Profile;
  error?: string;
} {
  if (!rawContent || typeof rawContent !== "string") {
    return { success: false, error: "Empty or invalid file content." };
  }

  if (new Blob([rawContent]).size > MAX_IMPORT_SIZE_BYTES) {
    return {
      success: false,
      error: "File is too large. Maximum allowed size is 1 MB.",
    };
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    return { success: false, error: "Invalid JSON format in file." };
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { success: false, error: "Profile JSON must be a valid object." };
  }

  // Strip prototype pollution
  const cleanData = sanitizeJsonObject(parsed);

  const result = ProfileSchema.safeParse(cleanData);
  if (!result.success) {
    const issueMessages = result.error.issues.map((i) => i.message).join("; ");
    return {
      success: false,
      error: `Invalid profile structure: ${issueMessages}`,
    };
  }

  return {
    success: true,
    profile: result.data,
  };
}

export function exportProfileToJson(profile: Profile): string {
  return JSON.stringify(profile, null, 2);
}

export function downloadProfileFile(profile: Profile, fileName = "cv-profile.json"): void {
  if (typeof window === "undefined") return;

  const jsonStr = exportProfileToJson(profile);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
