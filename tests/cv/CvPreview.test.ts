import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CvPreview } from "../../src/components/cv/CvPreview";
import { createDefaultEntry, createDefaultProfile, createField, createSection } from "../../src/lib/cv/defaults";

describe("CV preview", () => {
  it("renders education location and dates even when the title and organization are empty", () => {
    const profile = createDefaultProfile();
    const education = createSection("education");
    const entry = createDefaultEntry();
    entry.location = createField("University Campus", false);
    entry.startDate = createField("2022", false);
    entry.endDate = createField("2026", false);
    education.entries = [entry];
    profile.sections = [education];

    const markup = renderToStaticMarkup(createElement(CvPreview, { profile }));

    expect(markup).toContain("Education and Training");
    expect(markup).toContain("University Campus");
    expect(markup).toContain("2022");
    expect(markup).toContain("2026");
  });
});
