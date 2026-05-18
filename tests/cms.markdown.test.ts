import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../src/lib/cms/markdown";

describe("CMS markdown rendering", () => {
  it("renders headings and paragraphs", () => {
    expect(renderMarkdown("# Title\n\nBody text")).toContain("<h1>Title</h1>");
    expect(renderMarkdown("# Title\n\nBody text")).toContain("<p>Body text</p>");
  });

  it("removes script tags", () => {
    expect(renderMarkdown("Hello<script>alert(1)</script>")).not.toContain("<script>");
  });
});
