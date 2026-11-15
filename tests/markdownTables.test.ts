import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MessageBubble } from "../src/components/MessageBubble";

describe("assistant markdown", () => {
  it("renders GFM tables inside a horizontally scrollable wrapper", () => {
    const content = [
      "Fit summary:",
      "",
      "| Requirement | Your CV | Gap |",
      "| :--- | :---: | ---: |",
      "| Node.js | 3 years | none |",
      "| **PostgreSQL** | basic | indexing |",
    ].join("\n");
    const html = renderToStaticMarkup(
      React.createElement(MessageBubble, { message: { id: "m", role: "assistant", content, createdAt: 0 } })
    );
    expect(html).toContain("<table");
    expect(html).toContain("overflow-x-auto");
    expect(html.match(/<th[ >]/g)).toHaveLength(3);
    expect(html.match(/<td[ >]/g)).toHaveLength(6);
    expect(html).toContain("<strong>PostgreSQL</strong>");
    expect(html).toMatch(/text-align:\s*center/);
    expect(html).not.toContain("| Requirement");
  });
});
