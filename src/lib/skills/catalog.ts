import { z } from "zod";
import { BUNDLED_SKILLS } from "./bundled";

export const SkillNameSchema = z.enum(["cv-vacancy-match", "interview-preparation"]);
export type SkillName = z.infer<typeof SkillNameSchema>;
export const SKILL_LABELS: Record<SkillName, string> = {
  "cv-vacancy-match": "Compare CV with vacancy",
  "interview-preparation": "Interview preparation",
};

export function listSkills() {
  return BUNDLED_SKILLS.map(({ name, description }) => ({ name, description }));
}

export function getSkill(name: string) {
  return BUNDLED_SKILLS.find((skill) => skill.name === name) ?? null;
}

export function skillInstructions(name?: SkillName): string {
  const catalog = listSkills().map((skill) => `- ${skill.name}: ${skill.description}`).join("\n");
  const selected = name ? getSkill(name) : null;
  return `\nAvailable bundled career skills:\n${catalog}\nUse the selected career skill when a career context is provided. Loading a skill does not grant access to a CV or a vacancy; ask the user to select the skill and vacancy in this app if inputs are missing. An active skill is already loaded; do not reload it.\n${selected ? `\nActive application-owned skill: ${selected.name}\n${selected.body}` : ""}`;
}
