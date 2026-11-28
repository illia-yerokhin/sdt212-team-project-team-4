import { describe, expect, it } from "vitest";
import { citedEvidence, describeEvidence, linkEvidenceRefs, refsFromEvidenceHref, type CvEvidence } from "../src/lib/skills/evidence";

const evidence: CvEvidence[] = [
  { ref: "cv.summary", label: "Professional summary", text: "Built Python APIs with FastAPI." },
  { ref: "cv.sections[0].entries[0].title", label: "Work experience / entry 1 / title", text: "Backend intern" },
  { ref: "cv.sections[0].entries[0].description", label: "Work experience / entry 1 / description", text: "FastAPI and PostgreSQL services." },
  { ref: "cv.sections[1].entries[0].title", label: "Education and training / entry 1 / title", text: "Bachelor of Software Engineering and AI" },
  { ref: "cv.sections[1].entries[0].description", label: "Education and training / entry 1 / description", text: "Algorithms, databases, ML." },
];

describe("readable CV evidence", () => {
  it("keeps only the evidence the answer cites", () => {
    const cited = citedEvidence("Python: CV: cv.summary; degree: cv.sections[1].entries[0].title", evidence);
    expect(cited.map((e) => e.ref)).toEqual(["cv.summary", "cv.sections[1].entries[0].title"]);
  });

  it("groups fields of one CV entry with a readable section and entry name", () => {
    const [group] = describeEvidence(["cv.sections[1].entries[0].title", "cv.sections[1].entries[0].description"], evidence);
    expect(group).toMatchObject({ section: "Education and training", entry: "Bachelor of Software Engineering and AI" });
    expect(group.fields.map((f) => f.name)).toEqual(["Title", "Description"]);
  });

  it("turns a raw reference run, with the repeated quote, into one evidence link", () => {
    const raw = "| Degree | cv.sections[1].entries[0].title & cv.sections[1].entries[0].description (“Bachelor of Software Engineering and AI”) | Supported |";
    const linked = linkEvidenceRefs(raw, evidence);
    const href = `#cv-evidence:${encodeURIComponent("cv.sections[1].entries[0].title,cv.sections[1].entries[0].description")}`;
    expect(linked).toBe(`| Degree | [Education and training · Bachelor of Software Engineering and AI](${href}) | Supported |`);
    expect(refsFromEvidenceHref(href)).toEqual(["cv.sections[1].entries[0].title", "cv.sections[1].entries[0].description"]);
  });

  it("handles the CV: prefix, backticks and references to different entries", () => {
    const linked = linkEvidenceRefs("CV: `cv.summary`, `cv.sections[0].entries[0].title`", evidence);
    expect(linked).toBe(`[Professional summary](#cv-evidence:cv.summary) [Work experience · Backend intern](#cv-evidence:${encodeURIComponent("cv.sections[0].entries[0].title")})`);
  });

  it("leaves unknown references and other text unchanged, and reads refs back from a link", () => {
    expect(linkEvidenceRefs("CV: cv.sections[5].entries[2].title", evidence)).toBe("CV: cv.sections[5].entries[2].title");
    expect(linkEvidenceRefs("No refs here", evidence)).toBe("No refs here");
    expect(linkEvidenceRefs("CV: cv.summary", [])).toBe("CV: cv.summary");
    expect(refsFromEvidenceHref(`#cv-evidence:${encodeURIComponent("cv.summary,cv.sections[0].entries[0].title")}`)).toEqual(["cv.summary", "cv.sections[0].entries[0].title"]);
    expect(refsFromEvidenceHref("#cv-evidence:cv.summary,evil")).toEqual(["cv.summary"]);
    expect(refsFromEvidenceHref("https://example.test")).toBeNull();
  });
});
