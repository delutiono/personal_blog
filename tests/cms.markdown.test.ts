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

  it("removes javascript anchor hrefs", () => {
    const html = renderMarkdown('[Click me](javascript:alert(1))');

    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("href=");
  });

  it("removes javascript image sources", () => {
    const html = renderMarkdown('![Bad image](javascript:alert(1))');

    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("src=");
  });

  it("removes raw HTML event handlers", () => {
    const html = renderMarkdown('<img src="https://example.com/a.jpg" onerror="alert(1)">');

    expect(html).toContain('src="https://example.com/a.jpg"');
    expect(html).not.toContain("onerror");
  });

  it('adds noreferrer rel to links with target="_blank"', () => {
    const html = renderMarkdown('<a href="https://example.com" target="_blank">Example</a>');

    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noreferrer"');
  });
});
