import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { parseSkillFile } from "../scripts/build-skills.mjs";
import { getSkill, listSkills, skillInstructions } from "../src/lib/skills/catalog";
import { loadSkillTool } from "../src/lib/skills/loadSkill";

describe("bundled career skills", () => {
  it("lists metadata without instruction bodies and loads only bundled names", () => {
    expect(listSkills().map((skill) => skill.name)).toEqual(["cv-vacancy-match", "interview-preparation"]);
    expect(listSkills().every((skill) => !("body" in skill))).toBe(true);
    expect(getSkill("../../secrets")).toBeNull();
    expect(getSkill("https://example.test/SKILL.md")).toBeNull();
  });
  it("bundles the current SKILL.md files exactly", async () => {
    for (const skill of listSkills()) {
      const text = await readFile(`skills/${skill.name}/SKILL.md`, "utf8");
      expect(getSkill(skill.name)).toEqual(parseSkillFile(text, skill.name));
    }
  });
  it("keeps bodies out of the general prompt and activates the canonical selected body", () => {
    const match = getSkill("cv-vacancy-match")!;
    const interview = getSkill("interview-preparation")!;
    expect(skillInstructions()).not.toContain(match.body);
    expect(skillInstructions("cv-vacancy-match")).toContain(match.body);
    expect(skillInstructions("cv-vacancy-match")).not.toContain(interview.body);
    expect(interview.body).toContain("exactly one focused question");
  });
  it("exposes a read-only server-owned loader without profile access", async () => {
    expect(loadSkillTool).toMatchObject({ risk: "read", runsOn: "server" });
    expect(await loadSkillTool.execute({ name: "cv-vacancy-match" })).toEqual({ name: "cv-vacancy-match", instructions: getSkill("cv-vacancy-match")!.body });
    expect(await loadSkillTool.execute({ name: "unknown" })).toEqual({ error: "Unknown bundled skill." });
  });
  it("rejects malformed metadata, duplicate fields and mismatched folder names", () => {
    expect(() => parseSkillFile("# No front matter", "cv-vacancy-match")).toThrow();
    expect(() => parseSkillFile("---\nname: other\ndescription: Example\n---\nBody", "cv-vacancy-match")).toThrow();
    expect(() => parseSkillFile("---\nname: example\nname: example\ndescription: Example\n---\nBody", "example")).toThrow();
  });
});
