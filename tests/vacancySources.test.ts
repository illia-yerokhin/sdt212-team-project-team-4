import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MessageBubble } from "../src/components/MessageBubble";
import { citationSources } from "../src/lib/rag/context";
import { searchVacancies } from "../src/lib/rag/search";
import { vacancy } from "./jobsFixture";

describe("vacancy answer source links", () => {
  it("renders persisted source cards and refuses an invented Work.ua citation", () => {
    const result = searchVacancies([vacancy({ importedManually: true })], "Docker");
    const markup = renderToStaticMarkup(createElement(MessageBubble, { message: {
      id: "answer", role: "assistant", createdAt: 1,
      content: "Docker is required. [Source](https://www.work.ua/jobs/1234567/) [Invented](https://www.work.ua/jobs/999/) [HTTP](http://www.work.ua/jobs/998/)",
      sources: citationSources(result.fragments),
    } }));
    expect(markup).toContain('href="https://www.work.ua/jobs/1234567/"');
    expect(markup).not.toContain('href="https://www.work.ua/jobs/999/"');
    expect(markup).not.toContain('href="http://www.work.ua/jobs/998/"');
    expect(markup).toContain("unverified source");
    expect(markup).toContain("Manually imported");
    expect(markup).toContain("Saved snapshot");
  });
  it("renders verified DOU citations and blocks invented DOU vacancy URLs", () => {
    const job = vacancy({ id: "dou:123", source: "dou.ua", sourceUrl: "https://jobs.dou.ua/companies/example/vacancies/123/" });
    const result = searchVacancies([job], "Docker");
    const markup = renderToStaticMarkup(createElement(MessageBubble, { message: { id: "dou-answer", role: "assistant", createdAt: 1, content: "[Source](https://jobs.dou.ua/companies/example/vacancies/123/) [Invented](https://jobs.dou.ua/companies/example/vacancies/999/)", sources: citationSources(result.fragments) } }));
    expect(markup).toContain('href="https://jobs.dou.ua/companies/example/vacancies/123/"');
    expect(markup).not.toContain('href="https://jobs.dou.ua/companies/example/vacancies/999/"');
  });
  it("renders comparison requirements as an actual table with the active skill label", () => {
    const markup = renderToStaticMarkup(createElement(MessageBubble, { message: {
      id: "comparison", role: "assistant", createdAt: 1,
      career: { skillName: "cv-vacancy-match", vacancyId: "dou:123", sessionId: "one", revision: "1:1" },
      content: "| Requirement | CV evidence | Assessment |\n| --- | --- | --- |\n| Python | CV: cv.summary | Supported |",
    } }));
    expect(markup).toContain("<table");
    expect(markup).toContain("<th");
    expect(markup).toContain("Compare CV with vacancy");
    expect(markup).toContain("CV: cv.summary");
  });
});
