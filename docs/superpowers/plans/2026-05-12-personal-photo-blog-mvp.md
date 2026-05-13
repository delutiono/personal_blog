# Personal Photo Blog MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a usable MVP personal photography blog with Astro, MDX content, gallery pages, optimized display images, and original-photo download links.

**Architecture:** The site is a static Astro app. Content lives in Astro content collections, gallery metadata is validated at build time, and a Node/Sharp script generates thumbnails and display images from local originals. The first release uses local public media paths while keeping URL configuration ready for object storage.

**Tech Stack:** Astro, TypeScript, MDX, Sharp, Vitest, Playwright, npm, Node.js 20+.

---

## Current Context

- Workspace root: `D:\bmad-method`
- Existing product spec: `docs/superpowers/specs/2026-05-12-personal-photo-blog-design.md`
- Current directory is not a Git repository. Task 1 initializes Git so later steps can commit.
- Official docs checked while writing this plan:
  - Astro content collections support local Markdown, MDX, YAML, TOML, JSON, and remote content via `astro:content`.
  - Astro MDX integration is installed with `npx astro add mdx` or `npm install @astrojs/mdx` plus `integrations: [mdx()]`.
  - Sharp `resize()` supports `inside` fit for preserving aspect ratio while bounding image dimensions.
  - Vitest is installed with `npm install -D vitest` and requires modern Node/Vite.

## File Structure

Create this application structure:

```text
package.json
astro.config.mjs
tsconfig.json
vitest.config.ts
playwright.config.ts
src/content.config.ts
src/lib/schemas.ts
src/content/galleries/shanghai-night.yml
src/content/journal/first-photo-walk.mdx
src/content/notes/image-workflow.mdx
src/data/site.ts
src/lib/media.ts
src/lib/content.ts
src/lib/gallery.ts
src/layouts/BaseLayout.astro
src/layouts/ArticleLayout.astro
src/components/SiteHeader.astro
src/components/SiteFooter.astro
src/components/GalleryCard.astro
src/components/PhotoGrid.astro
src/components/Lightbox.astro
src/pages/index.astro
src/pages/galleries/index.astro
src/pages/galleries/[slug].astro
src/pages/journal/index.astro
src/pages/journal/[slug].astro
src/pages/notes/index.astro
src/pages/notes/[slug].astro
src/pages/archive.astro
src/pages/about.astro
src/styles/global.css
scripts/process-images.ts
tests/media.test.ts
tests/gallery.test.ts
tests/content.test.ts
tests/e2e/site.spec.ts
media/originals/shanghai-night/bund-view.txt
public/media/processed/.gitkeep
public/media/originals/.gitkeep
```

Responsibilities:

- `src/lib/schemas.ts`: owns reusable Zod schemas for gallery, journal, and notes.
- `src/content.config.ts`: wires schemas into Astro content collections.
- `src/lib/media.ts`: resolves processed image URLs and original download URLs.
- `src/lib/content.ts`: sorts and groups content.
- `src/lib/gallery.ts`: validates and normalizes gallery photo data.
- `scripts/process-images.ts`: creates web display images and thumbnails; supports dry-run.
- `tests/*.test.ts`: unit tests for schemas and helpers.
- `tests/e2e/site.spec.ts`: browser smoke checks.

## Task 1: Scaffold Astro Project

**Files:**
- Create: `package.json`
- Create: `astro.config.mjs`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `.gitignore`

- [ ] **Step 1: Initialize Git**

Run:

```powershell
git init
```

Expected: Git creates `.git/`.

- [ ] **Step 2: Create `package.json`**

Write:

```json
{
  "name": "personal-photo-blog",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "astro dev",
    "build": "npm run images:check && astro check && astro build",
    "preview": "astro preview",
    "check": "astro check",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "images": "tsx scripts/process-images.ts",
    "images:check": "tsx scripts/process-images.ts --dry-run"
  },
  "dependencies": {
    "@astrojs/check": "latest",
    "@astrojs/mdx": "latest",
    "astro": "latest",
    "sharp": "latest",
    "typescript": "latest"
  },
  "devDependencies": {
    "@playwright/test": "latest",
    "tsx": "latest",
    "vitest": "latest"
  }
}
```

- [ ] **Step 3: Install dependencies**

Run:

```powershell
npm install
```

Expected: `node_modules/` and `package-lock.json` are created.

- [ ] **Step 4: Create `astro.config.mjs`**

Write:

```js
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

export default defineConfig({
  integrations: [mdx()],
  site: "https://example.com"
});
```

- [ ] **Step 5: Create `tsconfig.json`**

Write:

```json
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

- [ ] **Step 6: Create test configs**

Write `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"]
  }
});
```

Write `playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  webServer: {
    command: "npm run dev -- --host 127.0.0.1",
    url: "http://127.0.0.1:4321",
    reuseExistingServer: true
  },
  use: {
    baseURL: "http://127.0.0.1:4321"
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } }
  ]
});
```

- [ ] **Step 7: Create `.gitignore`**

Write:

```gitignore
node_modules/
dist/
.astro/
.superpowers/
playwright-report/
test-results/
.env
```

- [ ] **Step 8: Verify scaffold**

Run:

```powershell
npm run check
```

Expected: command completes without TypeScript errors.

- [ ] **Step 9: Commit**

Run:

```powershell
git add package.json package-lock.json astro.config.mjs tsconfig.json vitest.config.ts playwright.config.ts .gitignore
git commit -m "chore: scaffold astro photo blog"
```

## Task 2: Define Content Schemas And Sample Content

**Files:**
- Create: `src/content.config.ts`
- Create: `src/lib/schemas.ts`
- Create: `src/content/galleries/shanghai-night.yml`
- Create: `src/content/journal/first-photo-walk.mdx`
- Create: `src/content/notes/image-workflow.mdx`
- Create: `media/originals/shanghai-night/bund-view.txt`
- Create: `public/media/processed/.gitkeep`
- Create: `public/media/originals/.gitkeep`
- Test: `tests/content.test.ts`

- [ ] **Step 1: Write schema test**

Create `tests/content.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { gallerySchema, journalSchema, noteSchema } from "../src/lib/schemas";

describe("content schemas", () => {
  it("accepts the MVP gallery shape", () => {
    const parsed = gallerySchema.parse({
      title: "Shanghai Night",
      summary: "A short night walk along the river.",
      date: "2026-05-12",
      location: "Shanghai",
      tags: ["city", "night"],
      cover: "/media/processed/shanghai-night/bund-view-display.webp",
      photos: [
        {
          id: "bund-view",
          title: "Bund View",
          original: "media/originals/shanghai-night/bund-view.jpg",
          display: "/media/processed/shanghai-night/bund-view-display.webp",
          thumbnail: "/media/processed/shanghai-night/bund-view-thumb.webp",
          capturedAt: "2026-05-12",
          alt: "Night skyline by the river"
        }
      ]
    });

    expect(parsed.photos[0].id).toBe("bund-view");
  });

  it("requires journal titles", () => {
    expect(() => journalSchema.parse({ date: "2026-05-12", tags: [] })).toThrow();
  });

  it("requires note topics", () => {
    expect(() => noteSchema.parse({ title: "Workflow", date: "2026-05-12", tags: [] })).toThrow();
  });
});
```

- [ ] **Step 2: Run failing test**

Run:

```powershell
npm run test -- tests/content.test.ts
```

Expected: FAIL because `src/lib/schemas.ts` does not exist.

- [ ] **Step 3: Create reusable schemas**

Create `src/lib/schemas.ts`:

```ts
import { z } from "astro/zod";

const photoSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  original: z.string().min(1),
  display: z.string().min(1),
  thumbnail: z.string().min(1),
  capturedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  alt: z.string().min(1),
  camera: z.string().optional(),
  lens: z.string().optional(),
  exif: z.string().optional()
});

export const gallerySchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  location: z.string().min(1),
  tags: z.array(z.string()).default([]),
  cover: z.string().min(1),
  photos: z.array(photoSchema).min(1)
});

export const journalSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tags: z.array(z.string()).default([]),
  cover: z.string().optional(),
  relatedGalleries: z.array(z.string()).default([])
});

export const noteSchema = z.object({
  title: z.string().min(1),
  topic: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  tags: z.array(z.string()).default([]),
  relatedNotes: z.array(z.string()).default([])
});

```

- [ ] **Step 4: Create `src/content.config.ts`**

Write:

```ts
import { defineCollection } from "astro:content";
import { gallerySchema, journalSchema, noteSchema } from "./lib/schemas";

const galleries = defineCollection({ type: "data", schema: gallerySchema });
const journal = defineCollection({ type: "content", schema: journalSchema });
const notes = defineCollection({ type: "content", schema: noteSchema });

export const collections = { galleries, journal, notes };
```

- [ ] **Step 5: Add sample gallery**

Create `src/content/galleries/shanghai-night.yml`:

```yaml
title: Shanghai Night
summary: A short night walk along the river.
date: "2026-05-12"
location: Shanghai
tags:
  - city
  - night
cover: /media/processed/shanghai-night/bund-view-display.webp
photos:
  - id: bund-view
    title: Bund View
    original: media/originals/shanghai-night/bund-view.jpg
    display: /media/processed/shanghai-night/bund-view-display.webp
    thumbnail: /media/processed/shanghai-night/bund-view-thumb.webp
    capturedAt: "2026-05-12"
    alt: Night skyline by the river
```

- [ ] **Step 6: Add sample MDX content**

Create `src/content/journal/first-photo-walk.mdx`:

```mdx
---
title: First Photo Walk
summary: A short note about starting the photography archive.
date: "2026-05-12"
tags:
  - photography
  - journal
cover: /media/processed/shanghai-night/bund-view-display.webp
relatedGalleries:
  - shanghai-night
---

This is the first journal entry for the photo blog.
```

Create `src/content/notes/image-workflow.mdx`:

```mdx
---
title: Image Workflow
topic: Publishing
date: "2026-05-12"
updated: "2026-05-12"
tags:
  - workflow
  - images
relatedNotes: []
---

Original files stay in `media/originals`. Display images are generated into `public/media/processed`.
```

- [ ] **Step 7: Add media placeholders**

Create these empty placeholder files:

```text
media/originals/shanghai-night/bund-view.txt
public/media/processed/.gitkeep
public/media/originals/.gitkeep
```

The `.txt` file documents that a real `bund-view.jpg` must be supplied before image processing passes.

- [ ] **Step 8: Run tests**

Run:

```powershell
npm run test -- tests/content.test.ts
```

Expected: PASS.

- [ ] **Step 9: Commit**

Run:

```powershell
git add src/content.config.ts src/lib/schemas.ts src/content tests/content.test.ts media public
git commit -m "feat: define content collections"
```

## Task 3: Implement Media URL Helpers

**Files:**
- Create: `src/data/site.ts`
- Create: `src/lib/media.ts`
- Test: `tests/media.test.ts`

- [ ] **Step 1: Write failing media tests**

Create `tests/media.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getDownloadUrl, getProcessedUrl, isOriginalPath } from "../src/lib/media";

describe("media helpers", () => {
  it("keeps processed public URLs unchanged", () => {
    expect(getProcessedUrl("/media/processed/a.webp")).toBe("/media/processed/a.webp");
  });

  it("maps local original paths to public download URLs", () => {
    expect(getDownloadUrl("media/originals/set/a.jpg")).toBe("/media/originals/set/a.jpg");
  });

  it("recognizes original media paths", () => {
    expect(isOriginalPath("media/originals/set/a.raw")).toBe(true);
    expect(isOriginalPath("/media/processed/set/a.webp")).toBe(false);
  });
});
```

- [ ] **Step 2: Run failing test**

Run:

```powershell
npm run test -- tests/media.test.ts
```

Expected: FAIL because `src/lib/media.ts` does not exist.

- [ ] **Step 3: Create site config**

Create `src/data/site.ts`:

```ts
export const site = {
  title: "Photo Notes",
  description: "A personal site for photography, essays, and notes.",
  author: "16029",
  mediaBaseUrl: ""
};
```

- [ ] **Step 4: Implement media helpers**

Create `src/lib/media.ts`:

```ts
import { site } from "../data/site";

export function normalizePath(path: string): string {
  return path.replaceAll("\\", "/").replace(/^\/+/, "");
}

export function getProcessedUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/")) return path;
  return `/${normalizePath(path)}`;
}

export function getDownloadUrl(originalPath: string): string {
  if (originalPath.startsWith("http://") || originalPath.startsWith("https://")) return originalPath;
  const normalized = normalizePath(originalPath);
  const publicPath = normalized.startsWith("public/")
    ? normalized.replace(/^public/, "")
    : `/${normalized}`;
  return `${site.mediaBaseUrl}${publicPath}`;
}

export function isOriginalPath(path: string): boolean {
  return normalizePath(path).startsWith("media/originals/");
}
```

- [ ] **Step 5: Run tests**

Run:

```powershell
npm run test -- tests/media.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/data/site.ts src/lib/media.ts tests/media.test.ts
git commit -m "feat: add media url helpers"
```

## Task 4: Implement Gallery Normalization

**Files:**
- Create: `src/lib/gallery.ts`
- Test: `tests/gallery.test.ts`

- [ ] **Step 1: Write failing gallery tests**

Create `tests/gallery.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getGalleryYear, sortGalleriesByDate, uniqueTags } from "../src/lib/gallery";

const galleries = [
  { id: "old", data: { date: "2025-01-01", tags: ["city"] } },
  { id: "new", data: { date: "2026-05-12", tags: ["city", "night"] } }
];

describe("gallery helpers", () => {
  it("sorts galleries newest first", () => {
    expect(sortGalleriesByDate(galleries).map((item) => item.id)).toEqual(["new", "old"]);
  });

  it("extracts gallery year", () => {
    expect(getGalleryYear({ data: { date: "2026-05-12" } })).toBe("2026");
  });

  it("deduplicates tags", () => {
    expect(uniqueTags(galleries)).toEqual(["city", "night"]);
  });
});
```

- [ ] **Step 2: Run failing test**

Run:

```powershell
npm run test -- tests/gallery.test.ts
```

Expected: FAIL because `src/lib/gallery.ts` does not exist.

- [ ] **Step 3: Implement gallery helpers**

Create `src/lib/gallery.ts`:

```ts
type EntryWithDate = { id: string; data: { date: string; tags?: string[] } };

export function sortGalleriesByDate<T extends EntryWithDate>(entries: T[]): T[] {
  return [...entries].sort((a, b) => b.data.date.localeCompare(a.data.date));
}

export function getGalleryYear(entry: { data: { date: string } }): string {
  return entry.data.date.slice(0, 4);
}

export function uniqueTags(entries: Array<{ data: { tags?: string[] } }>): string[] {
  return Array.from(new Set(entries.flatMap((entry) => entry.data.tags ?? []))).sort((a, b) =>
    a.localeCompare(b)
  );
}
```

- [ ] **Step 4: Run tests**

Run:

```powershell
npm run test -- tests/gallery.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```powershell
git add src/lib/gallery.ts tests/gallery.test.ts
git commit -m "feat: add gallery helpers"
```

## Task 5: Implement Image Processing Script

**Files:**
- Create: `scripts/process-images.ts`
- Modify: `src/content/galleries/shanghai-night.yml`
- Test: `tests/media.test.ts`

- [ ] **Step 1: Extend media tests for path normalization**

Append to `tests/media.test.ts`:

```ts
it("normalizes Windows paths", () => {
  expect(getDownloadUrl("media\\originals\\set\\a.jpg")).toBe("/media/originals/set/a.jpg");
});
```

- [ ] **Step 2: Run tests**

Run:

```powershell
npm run test -- tests/media.test.ts
```

Expected: PASS. This verifies existing helper behavior before adding the script.

- [ ] **Step 3: Create image script**

Create `scripts/process-images.ts`:

```ts
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const root = process.cwd();
const originalsDir = path.join(root, "media", "originals");
const processedDir = path.join(root, "public", "media", "processed");
const originalPublicDir = path.join(root, "public", "media", "originals");

const supported = new Set([".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"]);

async function walk(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    })
  );
  return files.flat();
}

function outputPaths(file: string) {
  const relative = path.relative(originalsDir, file);
  const parsed = path.parse(relative);
  const outputFolder = path.join(processedDir, parsed.dir);
  const originalFolder = path.join(originalPublicDir, parsed.dir);
  return {
    display: path.join(outputFolder, `${parsed.name}-display.webp`),
    thumb: path.join(outputFolder, `${parsed.name}-thumb.webp`),
    originalCopy: path.join(originalFolder, parsed.base)
  };
}

async function processFile(file: string) {
  const ext = path.extname(file).toLowerCase();
  if (!supported.has(ext)) return;
  const outputs = outputPaths(file);
  if (dryRun) {
    console.log(`[dry-run] ${path.relative(root, file)}`);
    return;
  }
  await fs.mkdir(path.dirname(outputs.display), { recursive: true });
  await fs.mkdir(path.dirname(outputs.originalCopy), { recursive: true });
  await sharp(file).resize({ width: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toFile(outputs.display);
  await sharp(file).resize({ width: 640, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(outputs.thumb);
  await fs.copyFile(file, outputs.originalCopy);
}

async function main() {
  try {
    await fs.access(originalsDir);
  } catch {
    throw new Error(`Missing originals directory: ${path.relative(root, originalsDir)}`);
  }
  const files = await walk(originalsDir);
  const imageFiles = files.filter((file) => supported.has(path.extname(file).toLowerCase()));
  if (imageFiles.length === 0) {
    throw new Error("No supported source images found in media/originals");
  }
  for (const file of imageFiles) {
    await processFile(file);
  }
  console.log(`${dryRun ? "Checked" : "Processed"} ${imageFiles.length} image(s).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
```

- [ ] **Step 4: Generate a real sample image**

Run this command to create a small JPEG fixture:

```powershell
node -e "import('sharp').then(({default:sharp})=>sharp({create:{width:1200,height:800,channels:3,background:'#50645d'}}).jpeg({quality:82}).toFile('media/originals/shanghai-night/bund-view.jpg'))"
```

Expected file:

```text
media/originals/shanghai-night/bund-view.jpg
```

- [ ] **Step 5: Run image generation**

Run:

```powershell
npm run images
```

Expected:

```text
Processed 1 image(s).
```

Expected files:

```text
public/media/processed/shanghai-night/bund-view-display.webp
public/media/processed/shanghai-night/bund-view-thumb.webp
public/media/originals/shanghai-night/bund-view.jpg
```

- [ ] **Step 6: Run dry-run check**

Run:

```powershell
npm run images:check
```

Expected:

```text
[dry-run] media\originals\shanghai-night\bund-view.jpg
Checked 1 image(s).
```

- [ ] **Step 7: Commit**

Run:

```powershell
git add scripts/process-images.ts tests/media.test.ts media public src/content/galleries/shanghai-night.yml
git commit -m "feat: add image processing pipeline"
```

## Task 6: Build Shared Layout And Styling

**Files:**
- Create: `src/layouts/BaseLayout.astro`
- Create: `src/layouts/ArticleLayout.astro`
- Create: `src/components/SiteHeader.astro`
- Create: `src/components/SiteFooter.astro`
- Create: `src/styles/global.css`

- [ ] **Step 1: Create global CSS**

Create `src/styles/global.css`:

```css
:root {
  color-scheme: light;
  --bg: #f8f8f5;
  --text: #191916;
  --muted: #686860;
  --line: #deded6;
  --panel: #ffffff;
  --accent: #2f5d50;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
}
a { color: inherit; text-decoration-thickness: 0.08em; text-underline-offset: 0.18em; }
img { display: block; max-width: 100%; height: auto; }
.container { width: min(1120px, calc(100% - 32px)); margin: 0 auto; }
.section { padding: 56px 0; }
.eyebrow { color: var(--muted); font-size: 0.78rem; letter-spacing: 0; text-transform: uppercase; }
.grid { display: grid; gap: 20px; }
.card { background: transparent; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.card-body { padding: 16px; }
@media (max-width: 720px) {
  .section { padding: 36px 0; }
}
```

- [ ] **Step 2: Create site header**

Create `src/components/SiteHeader.astro`:

```astro
---
const links = [
  { href: "/galleries/", label: "Galleries" },
  { href: "/journal/", label: "Journal" },
  { href: "/notes/", label: "Notes" },
  { href: "/archive/", label: "Archive" },
  { href: "/about/", label: "About" }
];
---
<header class="site-header">
  <a class="brand" href="/">Photo Notes</a>
  <nav aria-label="Main navigation">
    {links.map((link) => <a href={link.href}>{link.label}</a>)}
  </nav>
</header>
<style>
  .site-header {
    align-items: center;
    border-bottom: 1px solid var(--line);
    display: flex;
    justify-content: space-between;
    min-height: 72px;
    padding: 0 max(16px, calc((100vw - 1120px) / 2));
  }
  .brand { font-weight: 650; text-decoration: none; }
  nav { display: flex; gap: 18px; flex-wrap: wrap; }
  nav a { color: var(--muted); font-size: 0.95rem; text-decoration: none; }
  nav a:hover { color: var(--text); }
  @media (max-width: 640px) {
    .site-header { align-items: flex-start; flex-direction: column; gap: 10px; padding: 18px 16px; }
  }
</style>
```

- [ ] **Step 3: Create footer and layouts**

Create `src/components/SiteFooter.astro`:

```astro
<footer class="site-footer">
  <p>© 2026 Photo Notes</p>
</footer>
<style>
  .site-footer {
    border-top: 1px solid var(--line);
    color: var(--muted);
    margin-top: 72px;
    padding: 28px max(16px, calc((100vw - 1120px) / 2));
  }
</style>
```

Create `src/layouts/BaseLayout.astro`:

```astro
---
import SiteHeader from "../components/SiteHeader.astro";
import SiteFooter from "../components/SiteFooter.astro";
import "../styles/global.css";

const { title = "Photo Notes", description = "A personal photography blog." } = Astro.props;
---
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="description" content={description} />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{title}</title>
  </head>
  <body>
    <SiteHeader />
    <main>
      <slot />
    </main>
    <SiteFooter />
  </body>
</html>
```

Create `src/layouts/ArticleLayout.astro`:

```astro
---
import BaseLayout from "./BaseLayout.astro";
const { title, summary, date } = Astro.props;
---
<BaseLayout title={`${title} | Photo Notes`} description={summary}>
  <article class="container article">
    <p class="eyebrow">{date}</p>
    <h1>{title}</h1>
    <p class="summary">{summary}</p>
    <slot />
  </article>
</BaseLayout>
<style>
  .article { max-width: 760px; padding-top: 56px; }
  h1 { font-size: clamp(2rem, 6vw, 4rem); line-height: 1.05; margin: 0 0 16px; }
  .summary { color: var(--muted); font-size: 1.1rem; margin-bottom: 36px; }
  :global(.article p) { margin: 0 0 1.1rem; }
</style>
```

- [ ] **Step 4: Run check**

Run:

```powershell
npm run check
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```powershell
git add src/layouts src/components src/styles
git commit -m "feat: add shared site layout"
```

## Task 7: Build Galleries And Home Pages

**Files:**
- Create: `src/components/GalleryCard.astro`
- Create: `src/components/PhotoGrid.astro`
- Create: `src/components/Lightbox.astro`
- Create: `src/pages/index.astro`
- Create: `src/pages/galleries/index.astro`
- Create: `src/pages/galleries/[slug].astro`

- [ ] **Step 1: Create gallery card**

Create `src/components/GalleryCard.astro`:

```astro
---
const { href, title, summary, cover, meta } = Astro.props;
---
<a class="gallery-card" href={href}>
  <img src={cover} alt="" loading="lazy" />
  <span>{meta}</span>
  <h2>{title}</h2>
  <p>{summary}</p>
</a>
<style>
  .gallery-card { display: block; text-decoration: none; }
  img { aspect-ratio: 4 / 3; object-fit: cover; width: 100%; background: var(--line); }
  span { color: var(--muted); display: block; font-size: 0.85rem; margin-top: 12px; }
  h2 { font-size: 1.25rem; margin: 4px 0; }
  p { color: var(--muted); margin: 0; }
</style>
```

- [ ] **Step 2: Create photo grid and lightbox**

Create `src/components/PhotoGrid.astro`:

```astro
---
import { getDownloadUrl } from "../lib/media";
const { photos } = Astro.props;
---
<div class="photo-grid">
  {photos.map((photo) => (
    <figure>
      <a href={photo.display} data-lightbox>
        <img src={photo.thumbnail} alt={photo.alt} loading="lazy" />
      </a>
      <figcaption>
        <span>{photo.title}</span>
        <a href={getDownloadUrl(photo.original)} download>Download original</a>
      </figcaption>
    </figure>
  ))}
</div>
<style>
  .photo-grid { display: grid; gap: 14px; grid-template-columns: repeat(3, 1fr); }
  figure { margin: 0; }
  img { aspect-ratio: 1 / 1; object-fit: cover; width: 100%; background: var(--line); }
  figcaption { color: var(--muted); display: flex; font-size: 0.85rem; gap: 12px; justify-content: space-between; padding-top: 8px; }
  @media (max-width: 760px) { .photo-grid { grid-template-columns: 1fr 1fr; } }
</style>
```

Create `src/components/Lightbox.astro`:

```astro
<div class="lightbox" data-lightbox-root hidden>
  <button type="button" aria-label="Close image" data-lightbox-close>×</button>
  <img alt="" data-lightbox-image />
</div>
<script>
  const root = document.querySelector("[data-lightbox-root]");
  const image = document.querySelector("[data-lightbox-image]");
  const close = document.querySelector("[data-lightbox-close]");
  document.querySelectorAll("[data-lightbox]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      image.src = link.href;
      root.hidden = false;
    });
  });
  close?.addEventListener("click", () => {
    root.hidden = true;
    image.removeAttribute("src");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && root) root.hidden = true;
  });
</script>
<style>
  .lightbox { align-items: center; background: rgba(10, 10, 10, 0.88); inset: 0; justify-content: center; padding: 24px; position: fixed; z-index: 10; }
  .lightbox:not([hidden]) { display: flex; }
  button { background: white; border: 0; border-radius: 999px; height: 40px; position: fixed; right: 20px; top: 20px; width: 40px; }
  img { max-height: 88vh; max-width: 92vw; object-fit: contain; }
</style>
```

- [ ] **Step 3: Create home page**

Create `src/pages/index.astro`:

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../layouts/BaseLayout.astro";
import GalleryCard from "../components/GalleryCard.astro";
import { sortGalleriesByDate } from "../lib/gallery";

const galleries = sortGalleriesByDate(await getCollection("galleries"));
const journal = (await getCollection("journal")).sort((a, b) => b.data.date.localeCompare(a.data.date));
const notes = (await getCollection("notes")).sort((a, b) => b.data.date.localeCompare(a.data.date));
const featured = galleries[0];
---
<BaseLayout title="Photo Notes">
  <section class="hero">
    <img src={featured.data.cover} alt="" />
    <div class="hero-copy">
      <p class="eyebrow">Featured Gallery</p>
      <h1>{featured.data.title}</h1>
      <p>{featured.data.summary}</p>
      <a href={`/galleries/${featured.id}/`}>View gallery</a>
    </div>
  </section>
  <section class="container section">
    <p class="eyebrow">Galleries</p>
    <div class="gallery-list">
      {galleries.map((gallery) => (
        <GalleryCard href={`/galleries/${gallery.id}/`} title={gallery.data.title} summary={gallery.data.summary} cover={gallery.data.cover} meta={`${gallery.data.location} · ${gallery.data.date}`} />
      ))}
    </div>
  </section>
  <section class="container section two-col">
    <div>
      <p class="eyebrow">Journal</p>
      {journal.slice(0, 3).map((entry) => <p><a href={`/journal/${entry.id}/`}>{entry.data.title}</a></p>)}
    </div>
    <div>
      <p class="eyebrow">Notes</p>
      {notes.slice(0, 3).map((entry) => <p><a href={`/notes/${entry.id}/`}>{entry.data.title}</a></p>)}
    </div>
  </section>
</BaseLayout>
<style>
  .hero { min-height: calc(100vh - 72px); position: relative; }
  .hero img { height: calc(100vh - 120px); min-height: 520px; object-fit: cover; width: 100%; }
  .hero-copy { background: var(--bg); bottom: 0; left: max(16px, calc((100vw - 1120px) / 2)); max-width: 520px; padding: 28px; position: absolute; }
  h1 { font-size: clamp(2.5rem, 8vw, 6rem); line-height: 0.98; margin: 0 0 12px; }
  .gallery-list { display: grid; gap: 28px; grid-template-columns: repeat(3, 1fr); }
  .two-col { display: grid; gap: 40px; grid-template-columns: 1fr 1fr; }
  @media (max-width: 760px) {
    .hero img { height: 64vh; min-height: 360px; }
    .hero-copy { position: static; max-width: none; }
    .gallery-list, .two-col { grid-template-columns: 1fr; }
  }
</style>
```

- [ ] **Step 4: Create galleries pages**

Create `src/pages/galleries/index.astro`:

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import GalleryCard from "../../components/GalleryCard.astro";
import { sortGalleriesByDate } from "../../lib/gallery";
const galleries = sortGalleriesByDate(await getCollection("galleries"));
---
<BaseLayout title="Galleries | Photo Notes">
  <section class="container section">
    <p class="eyebrow">Galleries</p>
    <h1>Photography Series</h1>
    <div class="grid">
      {galleries.map((gallery) => (
        <GalleryCard href={`/galleries/${gallery.id}/`} title={gallery.data.title} summary={gallery.data.summary} cover={gallery.data.cover} meta={`${gallery.data.location} · ${gallery.data.date}`} />
      ))}
    </div>
  </section>
</BaseLayout>
<style>
  h1 { font-size: clamp(2rem, 6vw, 4rem); margin: 0 0 28px; }
  .grid { grid-template-columns: repeat(3, 1fr); }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
</style>
```

Create `src/pages/galleries/[slug].astro`:

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import Lightbox from "../../components/Lightbox.astro";
import PhotoGrid from "../../components/PhotoGrid.astro";

export async function getStaticPaths() {
  const galleries = await getCollection("galleries");
  return galleries.map((gallery) => ({ params: { slug: gallery.id }, props: { gallery } }));
}

const { gallery } = Astro.props;
---
<BaseLayout title={`${gallery.data.title} | Photo Notes`} description={gallery.data.summary}>
  <article class="container section">
    <p class="eyebrow">{gallery.data.location} · {gallery.data.date}</p>
    <h1>{gallery.data.title}</h1>
    <p class="summary">{gallery.data.summary}</p>
    <PhotoGrid photos={gallery.data.photos} />
  </article>
  <Lightbox />
</BaseLayout>
<style>
  h1 { font-size: clamp(2rem, 7vw, 5rem); line-height: 1; margin: 0 0 16px; }
  .summary { color: var(--muted); max-width: 720px; }
</style>
```

- [ ] **Step 5: Build**

Run:

```powershell
npm run build
```

Expected: build succeeds after `media/originals/shanghai-night/bund-view.jpg` exists.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/components src/pages
git commit -m "feat: build photography pages"
```

## Task 8: Build Journal, Notes, Archive, And About Pages

**Files:**
- Create: `src/pages/journal/index.astro`
- Create: `src/pages/journal/[slug].astro`
- Create: `src/pages/notes/index.astro`
- Create: `src/pages/notes/[slug].astro`
- Create: `src/pages/archive.astro`
- Create: `src/pages/about.astro`
- Create: `src/lib/content.ts`

- [ ] **Step 1: Create content helpers**

Create `src/lib/content.ts`:

```ts
export function sortByDateDesc<T extends { data: { date: string } }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => b.data.date.localeCompare(a.data.date));
}

export function groupByYear<T extends { data: { date: string } }>(entries: T[]): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const entry of entries) {
    const year = entry.data.date.slice(0, 4);
    grouped.set(year, [...(grouped.get(year) ?? []), entry]);
  }
  return grouped;
}
```

- [ ] **Step 2: Create Journal pages**

Create `src/pages/journal/index.astro`:

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { sortByDateDesc } from "../../lib/content";
const entries = sortByDateDesc(await getCollection("journal"));
---
<BaseLayout title="Journal | Photo Notes">
  <section class="container section">
    <p class="eyebrow">Journal</p>
    <h1>Essays and Photo Stories</h1>
    {entries.map((entry) => (
      <article class="listing">
        <p>{entry.data.date}</p>
        <h2><a href={`/journal/${entry.id}/`}>{entry.data.title}</a></h2>
        <span>{entry.data.summary}</span>
      </article>
    ))}
  </section>
</BaseLayout>
<style>
  h1 { font-size: clamp(2rem, 6vw, 4rem); }
  .listing { border-top: 1px solid var(--line); padding: 24px 0; }
  .listing p, .listing span { color: var(--muted); }
</style>
```

Create `src/pages/journal/[slug].astro`:

```astro
---
import { getCollection, render } from "astro:content";
import ArticleLayout from "../../layouts/ArticleLayout.astro";

export async function getStaticPaths() {
  const entries = await getCollection("journal");
  return entries.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
---
<ArticleLayout title={entry.data.title} summary={entry.data.summary} date={entry.data.date}>
  <Content />
</ArticleLayout>
```

- [ ] **Step 3: Create Notes pages**

Create `src/pages/notes/index.astro`:

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../../layouts/BaseLayout.astro";
import { sortByDateDesc } from "../../lib/content";
const entries = sortByDateDesc(await getCollection("notes"));
---
<BaseLayout title="Notes | Photo Notes">
  <section class="container section">
    <p class="eyebrow">Notes</p>
    <h1>Knowledge Notes</h1>
    {entries.map((entry) => (
      <article class="listing">
        <p>{entry.data.topic} · {entry.data.date}</p>
        <h2><a href={`/notes/${entry.id}/`}>{entry.data.title}</a></h2>
      </article>
    ))}
  </section>
</BaseLayout>
<style>
  h1 { font-size: clamp(2rem, 6vw, 4rem); }
  .listing { border-top: 1px solid var(--line); padding: 22px 0; }
  .listing p { color: var(--muted); }
</style>
```

Create `src/pages/notes/[slug].astro`:

```astro
---
import { getCollection, render } from "astro:content";
import ArticleLayout from "../../layouts/ArticleLayout.astro";

export async function getStaticPaths() {
  const entries = await getCollection("notes");
  return entries.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
---
<ArticleLayout title={entry.data.title} summary={entry.data.topic} date={entry.data.date}>
  <Content />
</ArticleLayout>
```

- [ ] **Step 4: Create Archive and About**

Create `src/pages/archive.astro`:

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../layouts/BaseLayout.astro";
import { groupByYear, sortByDateDesc } from "../lib/content";
const items = sortByDateDesc([...(await getCollection("journal")), ...(await getCollection("notes"))]);
const grouped = Array.from(groupByYear(items));
const galleries = await getCollection("galleries");
---
<BaseLayout title="Archive | Photo Notes">
  <section class="container section">
    <p class="eyebrow">Archive</p>
    <h1>Browse by Year and Series</h1>
    <h2>Series</h2>
    {galleries.map((gallery) => <p><a href={`/galleries/${gallery.id}/`}>{gallery.data.title}</a></p>)}
    <h2>Years</h2>
    {grouped.map(([year, entries]) => (
      <section>
        <h3>{year}</h3>
        {entries.map((entry) => <p>{entry.data.title}</p>)}
      </section>
    ))}
  </section>
</BaseLayout>
```

Create `src/pages/about.astro`:

```astro
---
import BaseLayout from "../layouts/BaseLayout.astro";
---
<BaseLayout title="About | Photo Notes">
  <section class="container section">
    <p class="eyebrow">About</p>
    <h1>About This Site</h1>
    <p>This is a personal place for photography, essays, and notes.</p>
  </section>
</BaseLayout>
```

- [ ] **Step 5: Build**

Run:

```powershell
npm run build
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/pages src/lib/content.ts
git commit -m "feat: add writing and archive pages"
```

## Task 9: Add E2E Smoke Checks

**Files:**
- Create: `tests/e2e/site.spec.ts`

- [ ] **Step 1: Install Playwright browsers**

Run:

```powershell
npx playwright install chromium
```

Expected: Chromium browser dependencies are installed.

- [ ] **Step 2: Create E2E smoke test**

Create `tests/e2e/site.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("home page shows photography-first content", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Shanghai Night" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View gallery" })).toBeVisible();
});

test("gallery page exposes original download link", async ({ page }) => {
  await page.goto("/galleries/shanghai-night/");
  await expect(page.getByRole("link", { name: "Download original" })).toHaveAttribute("href", "/media/originals/shanghai-night/bund-view.jpg");
});

test("mobile navigation remains visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
});
```

- [ ] **Step 3: Run E2E**

Run:

```powershell
npm run test:e2e
```

Expected: all three tests pass in desktop and mobile projects.

- [ ] **Step 4: Commit**

Run:

```powershell
git add tests/e2e/site.spec.ts playwright.config.ts
git commit -m "test: add browser smoke checks"
```

## Task 10: Final Verification And README

**Files:**
- Create: `README.md`
- Modify: `package.json`

- [ ] **Step 1: Create README**

Create `README.md`:

````md
# Personal Photo Blog

A static photography-first personal blog built with Astro, MDX, and a local image processing workflow.

## Content

- Galleries: `src/content/galleries`
- Journal: `src/content/journal`
- Notes: `src/content/notes`
- Original photos: `media/originals`
- Generated display images: `public/media/processed`
- Public original downloads: `public/media/originals`

## Commands

```powershell
npm install
npm run images
npm run dev
npm run build
npm run test
npm run test:e2e
```

## Publishing Flow

1. Add MDX content or gallery metadata.
2. Add original image files under `media/originals`.
3. Run `npm run images`.
4. Run `npm run build`.
5. Deploy `dist/`.
````

- [ ] **Step 2: Run full verification**

Run:

```powershell
npm run test
npm run build
npm run test:e2e
```

Expected:

```text
Test Files  3 passed
✓ built in
3 passed
```

The exact build timing can vary.

- [ ] **Step 3: Inspect generated site**

Run:

```powershell
npm run dev
```

Open:

```text
http://localhost:4321
```

Verify:

- Homepage first screen is photography-led.
- Gallery index shows the sample gallery.
- Gallery detail opens image lightbox.
- Original download link points to `/media/originals/shanghai-night/bund-view.jpg`.
- Journal and Notes pages render.
- Archive links to the gallery and content.
- Mobile width does not overlap navigation or hero text.

- [ ] **Step 4: Commit final docs**

Run:

```powershell
git add README.md package.json
git commit -m "docs: document photo blog workflow"
```

## Self-Review

- Spec coverage: The plan covers the static Astro site, MDX content, gallery metadata, original-photo download links, processed image generation, homepage, gallery pages, Journal, Notes, Archive, About, validation, responsive checks, and accessibility smoke checks.
- Scope control: CMS, login, full-text search, advanced EXIF filtering, map browsing, comments, newsletter, and automatic cloud backup are excluded from MVP.
- Type consistency: Gallery photo fields are consistently named `original`, `display`, `thumbnail`, `capturedAt`, `alt`, `camera`, `lens`, and `exif`.
- Placeholder scan: The plan avoids open placeholders. The sample image at `media/originals/shanghai-night/bund-view.jpg` is generated by a concrete command so Sharp output can be verified without requiring user-supplied binary assets.
