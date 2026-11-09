import { describe, it, expect } from "vitest";
import {
  exportProfileToJson,
  validateAndParseImportedJson,
  MAX_IMPORT_SIZE_BYTES,
} from "../../src/lib/cv/exportImport";
import { createDefaultProfile } from "../../src/lib/cv/defaults";

describe("CV Export and Import", () => {
  it("exports then imports a valid profile round-trip without loss", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "Jane Doe";
    profile.personalInfo.email.value = "jane@example.com";

    const json = exportProfileToJson(profile);
    const result = validateAndParseImportedJson(json);

    expect(result.success).toBe(true);
    expect(result.profile?.personalInfo.fullName.value).toBe("Jane Doe");
    expect(result.profile?.personalInfo.email.value).toBe("jane@example.com");
  });

  it("rejects content exceeding MAX_IMPORT_SIZE_BYTES (1 MB)", () => {
    const bigString = "x".repeat(MAX_IMPORT_SIZE_BYTES + 10);
    const result = validateAndParseImportedJson(bigString);
    expect(result.success).toBe(false);
    expect(result.error).toContain("too large");
  });

  it("rejects non-JSON content", () => {
    const result = validateAndParseImportedJson("not valid json <xml>");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Invalid JSON format");
  });

  it("rejects JSON that does not match ProfileSchema", () => {
    const badJson = JSON.stringify({ name: "hello", schemaVersion: "9.9.9" });
    const result = validateAndParseImportedJson(badJson);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Invalid profile structure");
  });

  it("sanitizes __proto__ keys from malicious imported JSON", () => {
    const profile = createDefaultProfile();
    profile.personalInfo.fullName.value = "Safe User";

    const rawObj = JSON.parse(exportProfileToJson(profile));
    const maliciousJson = `{"__proto__":{"polluted":true},${JSON.stringify(rawObj).slice(1)}`;

    const result = validateAndParseImportedJson(maliciousJson);
    expect(result.success).toBe(true);
    expect((Object.prototype as any).polluted).toBeUndefined();
  });
});
