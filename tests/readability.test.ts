import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function read(path: string) {
  return readFileSync(path, "utf8");
}

describe("readable Chinese copy", () => {
  it("keeps core site branding readable", () => {
    const header = read("src/components/SiteHeader.astro");
    const site = read("src/data/site.ts");

    expect(header).toContain("高山之上");
    expect(header).toContain("摄影记录");
    expect(header).toContain("主导航");
    expect(site).toContain("高山之上");
  });

  it("keeps sample content metadata readable", () => {
    const shanghai = read("src/content/galleries/shanghai-night.yml");
    const journal = read("src/content/journal/first-photo-walk.mdx");

    expect(shanghai).toContain("上海夜色");
    expect(shanghai).toContain("外滩远望");
    expect(journal).toContain("第一次摄影散步");
  });

  it("keeps project documentation readable", () => {
    const readme = read("README.md");

    expect(readme).toContain("# 高山之上");
    expect(readme).toContain("摄影记录");
    expect(readme).toContain("常用命令");
  });
});
