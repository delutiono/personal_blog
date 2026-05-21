# Astro Supabase CMS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the existing Astro photo blog from file-managed static content to a single-admin browser CMS backed by Supabase Auth, Database, and Storage.

**Architecture:** Keep the current Astro project and URL structure, switch to server rendering on Vercel, and introduce a focused CMS data layer that serves published content to the public site and draft content to authenticated admin/preview routes. Supabase owns content, auth, and media metadata; current MDX/YAML files are migration inputs and backup material.

**Tech Stack:** Astro, TypeScript, Supabase JavaScript SDK, Supabase SSR helpers, Supabase SQL/RLS, Vercel adapter, Vitest, Playwright, Markdown rendering.

---

## References

- Astro Vercel adapter docs: `https://docs.astro.build/en/guides/integrations-guide/vercel/`
- Astro Supabase backend docs: `https://docs.astro.build/en/guides/backend/supabase/`
- Supabase Astro SSR Auth docs: `https://supabase.com/docs/guides/auth/quickstarts/astrojs`

## Scope Check

The approved spec spans several areas: server deployment, Supabase schema, data reads, public route migration, admin auth, admin editing, media upload, preview, and migration scripts. This plan keeps them in one implementation plan because each task builds toward a single first-version CMS and produces testable software at each checkpoint.

The first execution pass should stop after Task 14 if the public site, admin editing, preview, and migration scripts work locally. Task 15 covers production deployment notes and should not block local feature completion.

## File Structure

### Configuration and environment

- Modify `package.json`: add Supabase, Vercel adapter, Markdown/YAML parsing dependencies, and CMS scripts.
- Modify `astro.config.mjs`: switch to `output: "server"` and add the Vercel adapter.
- Create `src/env.d.ts`: type required environment variables.
- Create `.env.example`: document required local variables without secrets.

### Database and Supabase helpers

- Create `supabase/schema.sql`: tables, indexes, RLS policies, storage buckets, and helper functions.
- Create `src/lib/cms/types.ts`: shared CMS TypeScript types used by public pages, admin pages, scripts, and tests.
- Create `src/lib/cms/validation.ts`: slug, status, post, gallery, and photo validation helpers.
- Create `src/lib/cms/supabase.ts`: browser/server/admin Supabase client factories.
- Create `src/lib/cms/auth.ts`: current-user lookup, admin-email check, and route guards.
- Create `src/lib/cms/storage.ts`: Storage public URL and upload-path helpers.

### CMS read/write layer

- Create `src/lib/cms/repository.ts`: public published reads and admin draft/published reads.
- Create `src/lib/cms/mutations.ts`: create/update/publish operations for posts, galleries, and photos.
- Create `src/lib/cms/markdown.ts`: Markdown-to-HTML rendering and sanitization boundary.
- Create `src/lib/cms/fixtures.ts`: small in-memory dataset for unit tests and no-Supabase empty-state tests.

### Public UI

- Modify `src/pages/index.astro`
- Modify `src/pages/galleries/index.astro`
- Modify `src/pages/galleries/[slug].astro`
- Modify `src/pages/journal/index.astro`
- Modify `src/pages/journal/[slug].astro`
- Modify `src/pages/notes/index.astro`
- Modify `src/pages/notes/[slug].astro`
- Modify `src/pages/archive.astro`
- Modify `src/components/GalleryCard.astro`
- Modify `src/components/PhotoGrid.astro`
- Create `src/components/ArticleBody.astro`
- Create `src/components/EmptyState.astro`

### Auth, admin, and preview routes

- Create `src/pages/admin/login.astro`
- Create `src/pages/admin/index.astro`
- Create `src/pages/admin/posts/index.astro`
- Create `src/pages/admin/posts/new.astro`
- Create `src/pages/admin/posts/[id].astro`
- Create `src/pages/admin/galleries/index.astro`
- Create `src/pages/admin/galleries/new.astro`
- Create `src/pages/admin/galleries/[id].astro`
- Create `src/pages/admin/media/index.astro`
- Create `src/pages/admin/settings.astro`
- Create `src/pages/preview/posts/[id].astro`
- Create `src/pages/preview/galleries/[id].astro`
- Create `src/pages/api/auth/signin.ts`
- Create `src/pages/api/auth/signout.ts`
- Create `src/pages/api/admin/posts.ts`
- Create `src/pages/api/admin/galleries.ts`
- Create `src/pages/api/admin/photos.ts`
- Create `src/pages/api/admin/upload.ts`
- Create `src/components/admin/AdminLayout.astro`
- Create `src/components/admin/PostEditor.astro`
- Create `src/components/admin/GalleryEditor.astro`
- Create `src/components/admin/MediaPicker.astro`

### Scripts and tests

- Create `scripts/cms-migrate.ts`
- Create `scripts/cms-seed.ts`
- Create `scripts/cms-check.ts`
- Create `tests/cms.validation.test.ts`
- Create `tests/cms.repository.test.ts`
- Create `tests/cms.markdown.test.ts`
- Create `tests/cms.migration.test.ts`
- Modify `tests/e2e/site.spec.ts`
- Create `tests/e2e/admin.spec.ts`

---

### Task 1: Server Rendering and Environment Groundwork

**Files:**
- Modify: `package.json`
- Modify: `astro.config.mjs`
- Create: `src/env.d.ts`
- Create: `.env.example`

- [ ] **Step 1: Install runtime dependencies**

Run:

```powershell
npm install @astrojs/vercel @supabase/supabase-js @supabase/ssr marked gray-matter js-yaml sanitize-html
npm install -D @types/js-yaml @types/sanitize-html
```

Expected: `package.json` and `package-lock.json` include the new packages.

- [ ] **Step 2: Update `package.json` scripts**

Add these scripts under the existing `scripts` object:

```json
{
  "cms:migrate": "tsx scripts/cms-migrate.ts",
  "cms:seed": "tsx scripts/cms-seed.ts",
  "cms:check": "tsx scripts/cms-check.ts"
}
```

Keep existing scripts unchanged.

- [ ] **Step 3: Switch Astro to Vercel server output**

Replace `astro.config.mjs` with:

```js
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import vercel from "@astrojs/vercel";

const repository = process.env.GITHUB_REPOSITORY?.split("/");
const owner = repository?.[0];
const repo = repository?.[1];
const isGitHubPagesBuild = Boolean(process.env.GITHUB_ACTIONS && owner && repo);
const isUserPage = repo?.toLowerCase().endsWith(".github.io") ?? false;
const base = isGitHubPagesBuild && !isUserPage ? `/${repo}` : "/";
const site = process.env.SITE_URL ?? (isGitHubPagesBuild ? `https://${owner}.github.io${base}` : "https://example.com");

export default defineConfig({
  integrations: [mdx()],
  adapter: vercel(),
  output: "server",
  site,
  base
});
```

- [ ] **Step 4: Add typed environment variables**

Create `src/env.d.ts`:

```ts
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL: string;
  readonly PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;
  readonly SUPABASE_SECRET_KEY: string;
  readonly ADMIN_EMAIL: string;
  readonly SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

- [ ] **Step 5: Add `.env.example`**

Create `.env.example`:

```dotenv
PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
SUPABASE_SECRET_KEY=sb_secret_your_key
ADMIN_EMAIL=you@example.com
SITE_URL=http://localhost:4321
```

- [ ] **Step 6: Verify configuration compiles**

Run:

```powershell
npm run check
```

Expected: command completes without TypeScript or Astro configuration errors.

- [ ] **Step 7: Commit**

Run:

```powershell
git add package.json package-lock.json astro.config.mjs src/env.d.ts .env.example
git commit -m "chore: enable server cms runtime"
```

---

### Task 2: Supabase Schema and RLS

**Files:**
- Create: `supabase/schema.sql`
- Test: manual execution in Supabase SQL editor or Supabase CLI project

- [ ] **Step 1: Create SQL schema file**

Create `supabase/schema.sql`:

```sql
create extension if not exists "pgcrypto";

create type public.content_status as enum ('draft', 'published');
create type public.post_type as enum ('journal', 'note');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  type public.post_type not null,
  title text not null check (length(trim(title)) > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null default '',
  body_markdown text not null default '',
  tags text[] not null default '{}',
  cover_image_path text,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type, slug)
);

create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null default '',
  location text not null default '',
  date date not null,
  tags text[] not null default '{}',
  cover_photo_id uuid,
  cover_image_path text,
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  caption text not null default '',
  alt text not null default '',
  original_path text,
  display_path text not null,
  thumbnail_path text not null,
  captured_at date,
  camera text,
  lens text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.galleries
  add constraint galleries_cover_photo_fk
  foreign key (cover_photo_id) references public.photos(id) on delete set null;

create index posts_published_idx on public.posts (type, published_at desc) where status = 'published';
create index galleries_published_idx on public.galleries (published_at desc, date desc) where status = 'published';
create index photos_gallery_order_idx on public.photos (gallery_id, sort_order asc, created_at asc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger posts_touch_updated_at
before update on public.posts
for each row execute function public.touch_updated_at();

create trigger galleries_touch_updated_at
before update on public.galleries
for each row execute function public.touch_updated_at();

create trigger photos_touch_updated_at
before update on public.photos
for each row execute function public.touch_updated_at();

alter table public.posts enable row level security;
alter table public.galleries enable row level security;
alter table public.photos enable row level security;

create policy "public reads published posts"
on public.posts
for select
to anon, authenticated
using (status = 'published');

create policy "public reads published galleries"
on public.galleries
for select
to anon, authenticated
using (status = 'published');

create policy "public reads photos for published galleries"
on public.photos
for select
to anon, authenticated
using (
  exists (
    select 1 from public.galleries
    where galleries.id = photos.gallery_id
    and galleries.status = 'published'
  )
);

insert into storage.buckets (id, name, public)
values
  ('display', 'display', true),
  ('originals', 'originals', false)
on conflict (id) do nothing;
```

The service-role key bypasses RLS for admin operations. If later using client-side authenticated writes, add admin-specific RLS policies tied to `auth.jwt()` claims.

- [ ] **Step 2: Execute schema**

Use Supabase SQL Editor and run the entire `supabase/schema.sql` file.

Expected:

```text
Success. No rows returned
```

- [ ] **Step 3: Commit**

Run:

```powershell
git add supabase/schema.sql
git commit -m "chore: add cms database schema"
```

---

### Task 3: CMS Types and Validation

**Files:**
- Create: `src/lib/cms/types.ts`
- Create: `src/lib/cms/validation.ts`
- Create: `tests/cms.validation.test.ts`

- [ ] **Step 1: Write failing validation tests**

Create `tests/cms.validation.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { assertPublishableGallery, assertPublishablePost, normalizeSlug } from "../src/lib/cms/validation";

describe("CMS validation", () => {
  it("normalizes slugs into lowercase dash-separated values", () => {
    expect(normalizeSlug(" Shanghai Night 2026 ")).toBe("shanghai-night-2026");
  });

  it("rejects publishing a post without markdown body", () => {
    expect(() =>
      assertPublishablePost({
        id: "post-1",
        type: "journal",
        title: "Post",
        slug: "post",
        summary: "Summary",
        bodyMarkdown: "",
        tags: [],
        coverImagePath: null,
        status: "draft",
        publishedAt: null,
        createdAt: "2026-05-15T00:00:00.000Z",
        updatedAt: "2026-05-15T00:00:00.000Z"
      })
    ).toThrow("Published posts require markdown body");
  });

  it("rejects publishing a gallery without photos", () => {
    expect(() =>
      assertPublishableGallery({
        gallery: {
          id: "gallery-1",
          title: "Gallery",
          slug: "gallery",
          summary: "Summary",
          location: "Shanghai",
          date: "2026-05-12",
          tags: [],
          coverPhotoId: null,
          coverImagePath: null,
          status: "draft",
          sortOrder: 0,
          publishedAt: null,
          createdAt: "2026-05-15T00:00:00.000Z",
          updatedAt: "2026-05-15T00:00:00.000Z"
        },
        photos: []
      })
    ).toThrow("Published galleries require at least one photo");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
npm run test -- tests/cms.validation.test.ts
```

Expected: FAIL because `src/lib/cms/validation.ts` does not exist.

- [ ] **Step 3: Add CMS types**

Create `src/lib/cms/types.ts`:

```ts
export type ContentStatus = "draft" | "published";
export type PostType = "journal" | "note";

export type CmsPost = {
  id: string;
  type: PostType;
  title: string;
  slug: string;
  summary: string;
  bodyMarkdown: string;
  tags: string[];
  coverImagePath: string | null;
  status: ContentStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CmsGallery = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  location: string;
  date: string;
  tags: string[];
  coverPhotoId: string | null;
  coverImagePath: string | null;
  status: ContentStatus;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CmsPhoto = {
  id: string;
  galleryId: string;
  title: string;
  caption: string;
  alt: string;
  originalPath: string | null;
  displayPath: string;
  thumbnailPath: string;
  capturedAt: string | null;
  camera: string | null;
  lens: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CmsGalleryWithPhotos = {
  gallery: CmsGallery;
  photos: CmsPhoto[];
};
```

- [ ] **Step 4: Add validation helpers**

Create `src/lib/cms/validation.ts`:

```ts
import type { CmsGalleryWithPhotos, CmsPost } from "./types";

export function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function assertValidSlug(slug: string): void {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Slug must use lowercase letters, numbers, and single dashes");
  }
}

export function assertPublishablePost(post: CmsPost): void {
  if (!post.title.trim()) throw new Error("Published posts require title");
  assertValidSlug(post.slug);
  if (!post.bodyMarkdown.trim()) throw new Error("Published posts require markdown body");
}

export function assertPublishableGallery(input: CmsGalleryWithPhotos): void {
  if (!input.gallery.title.trim()) throw new Error("Published galleries require title");
  assertValidSlug(input.gallery.slug);
  if (input.photos.length === 0) throw new Error("Published galleries require at least one photo");
  for (const photo of input.photos) {
    if (!photo.displayPath.trim()) throw new Error("Published gallery photos require display path");
    if (!photo.thumbnailPath.trim()) throw new Error("Published gallery photos require thumbnail path");
  }
}
```

- [ ] **Step 5: Verify tests pass**

Run:

```powershell
npm run test -- tests/cms.validation.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/lib/cms/types.ts src/lib/cms/validation.ts tests/cms.validation.test.ts
git commit -m "feat: add cms validation model"
```

---

### Task 4: Supabase Client Helpers and Admin Guard

**Files:**
- Create: `src/lib/cms/supabase.ts`
- Create: `src/lib/cms/auth.ts`
- Create: `tests/cms.auth.test.ts`

- [ ] **Step 1: Write failing auth tests**

Create `tests/cms.auth.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isAdminEmail } from "../src/lib/cms/auth";

describe("CMS auth helpers", () => {
  it("matches administrator email case-insensitively", () => {
    expect(isAdminEmail("Owner@Example.com", "owner@example.com")).toBe(true);
  });

  it("rejects empty or different emails", () => {
    expect(isAdminEmail("", "owner@example.com")).toBe(false);
    expect(isAdminEmail("editor@example.com", "owner@example.com")).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
npm run test -- tests/cms.auth.test.ts
```

Expected: FAIL because `src/lib/cms/auth.ts` does not exist.

- [ ] **Step 3: Add Supabase client factories**

Create `src/lib/cms/supabase.ts`:

```ts
import { createBrowserClient, createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { AstroCookies } from "astro";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const publishableKey = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = import.meta.env.SUPABASE_SECRET_KEY;

export function createCmsBrowserClient() {
  return createBrowserClient(supabaseUrl, publishableKey);
}

export function createCmsServerClient(request: Request, cookies: AstroCookies) {
  return createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get("Cookie") ?? "");
      },
      setAll(cookiesToSet) {
        for (const cookie of cookiesToSet) {
          cookies.set(cookie.name, cookie.value, {
            path: "/",
            ...cookie.options
          });
        }
      }
    }
  });
}

export function createCmsAdminClient() {
  return createClient(supabaseUrl, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

export function makeSetCookieHeader(name: string, value: string): string {
  return serializeCookieHeader(name, value, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: import.meta.env.PROD
  });
}
```

- [ ] **Step 4: Add auth helpers**

Create `src/lib/cms/auth.ts`:

```ts
import type { AstroCookies } from "astro";
import { createCmsServerClient } from "./supabase";

export function isAdminEmail(email: string | null | undefined, adminEmail = import.meta.env.ADMIN_EMAIL): boolean {
  return Boolean(email && adminEmail && email.trim().toLowerCase() === adminEmail.trim().toLowerCase());
}

export async function getCurrentUser(request: Request, cookies: AstroCookies) {
  const supabase = createCmsServerClient(request, cookies);
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

export async function requireAdmin(request: Request, cookies: AstroCookies): Promise<{ email: string }> {
  const user = await getCurrentUser(request, cookies);
  if (!isAdminEmail(user?.email)) {
    throw new Response("Forbidden", { status: 403 });
  }
  return { email: user.email ?? "" };
}
```

- [ ] **Step 5: Verify auth tests pass**

Run:

```powershell
npm run test -- tests/cms.auth.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/lib/cms/supabase.ts src/lib/cms/auth.ts tests/cms.auth.test.ts
git commit -m "feat: add cms supabase auth helpers"
```

---

### Task 5: Markdown Rendering Boundary

**Files:**
- Create: `src/lib/cms/markdown.ts`
- Create: `src/components/ArticleBody.astro`
- Create: `tests/cms.markdown.test.ts`

- [ ] **Step 1: Write failing Markdown tests**

Create `tests/cms.markdown.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
npm run test -- tests/cms.markdown.test.ts
```

Expected: FAIL because `src/lib/cms/markdown.ts` does not exist.

- [ ] **Step 3: Add Markdown renderer**

Create `src/lib/cms/markdown.ts`:

```ts
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

export function renderMarkdown(markdown: string): string {
  const raw = marked.parse(markdown, {
    async: false,
    gfm: true
  }) as string;

  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "h3"]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "loading"]
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noreferrer" }, true)
    }
  });
}
```

- [ ] **Step 4: Add ArticleBody component**

Create `src/components/ArticleBody.astro`:

```astro
---
const { html } = Astro.props as { html: string };
---
<div class="article-body" set:html={html} />
<style>
  .article-body :global(p) {
    margin: 0 0 1.1rem;
  }

  .article-body :global(img) {
    margin: 28px 0;
  }

  .article-body :global(h2),
  .article-body :global(h3) {
    line-height: 1.2;
    margin: 2rem 0 0.8rem;
  }
</style>
```

- [ ] **Step 5: Verify Markdown tests pass**

Run:

```powershell
npm run test -- tests/cms.markdown.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/lib/cms/markdown.ts src/components/ArticleBody.astro tests/cms.markdown.test.ts
git commit -m "feat: add safe markdown rendering"
```

---

### Task 6: CMS Repository Reads

**Files:**
- Create: `src/lib/cms/fixtures.ts`
- Create: `src/lib/cms/repository.ts`
- Create: `tests/cms.repository.test.ts`

- [ ] **Step 1: Write failing repository tests**

Create `tests/cms.repository.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createFixtureCmsRepository } from "../src/lib/cms/fixtures";

describe("CMS repository", () => {
  it("returns only published posts for public lists", async () => {
    const repo = createFixtureCmsRepository();
    const posts = await repo.listPublishedPosts("journal");
    expect(posts.map((post) => post.slug)).toEqual(["first-photo-walk"]);
  });

  it("returns gallery photos sorted by sort order", async () => {
    const repo = createFixtureCmsRepository();
    const gallery = await repo.getPublishedGalleryBySlug("shanghai-night");
    expect(gallery?.photos.map((photo) => photo.title)).toEqual(["外滩远望"]);
  });

  it("returns null for draft public lookups", async () => {
    const repo = createFixtureCmsRepository();
    await expect(repo.getPublishedPostBySlug("journal", "draft-note")).resolves.toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
npm run test -- tests/cms.repository.test.ts
```

Expected: FAIL because fixtures/repository do not exist.

- [ ] **Step 3: Add fixture repository**

Create `src/lib/cms/fixtures.ts`:

```ts
import type { CmsGallery, CmsGalleryWithPhotos, CmsPhoto, CmsPost, PostType } from "./types";
import type { CmsRepository } from "./repository";

const now = "2026-05-15T00:00:00.000Z";

export const fixturePosts: CmsPost[] = [
  {
    id: "post-1",
    type: "journal",
    title: "第一次照片漫步",
    slug: "first-photo-walk",
    summary: "一段用于测试的公开随笔。",
    bodyMarkdown: "公开内容",
    tags: ["摄影"],
    coverImagePath: null,
    status: "published",
    publishedAt: now,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "post-2",
    type: "journal",
    title: "草稿",
    slug: "draft-note",
    summary: "不应公开。",
    bodyMarkdown: "草稿内容",
    tags: [],
    coverImagePath: null,
    status: "draft",
    publishedAt: null,
    createdAt: now,
    updatedAt: now
  }
];

export const fixtureGalleries: CmsGallery[] = [
  {
    id: "gallery-1",
    title: "上海夜色",
    slug: "shanghai-night",
    summary: "一次沿江夜行的摄影记录。",
    location: "上海",
    date: "2026-05-12",
    tags: ["城市", "夜景"],
    coverPhotoId: "photo-1",
    coverImagePath: "/media/processed/shanghai-night/bund-view-display.webp",
    status: "published",
    sortOrder: 0,
    publishedAt: now,
    createdAt: now,
    updatedAt: now
  }
];

export const fixturePhotos: CmsPhoto[] = [
  {
    id: "photo-1",
    galleryId: "gallery-1",
    title: "外滩远望",
    caption: "",
    alt: "江边夜色中的城市天际线",
    originalPath: "media/originals/shanghai-night/bund-view.jpg",
    displayPath: "/media/processed/shanghai-night/bund-view-display.webp",
    thumbnailPath: "/media/processed/shanghai-night/bund-view-thumb.webp",
    capturedAt: "2026-05-12",
    camera: "示例相机",
    lens: "35mm",
    sortOrder: 0,
    createdAt: now,
    updatedAt: now
  }
];

export function createFixtureCmsRepository(): CmsRepository {
  return {
    async listPublishedPosts(type?: PostType) {
      return fixturePosts
        .filter((post) => post.status === "published" && (!type || post.type === type))
        .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
    },
    async getPublishedPostBySlug(type, slug) {
      return fixturePosts.find((post) => post.status === "published" && post.type === type && post.slug === slug) ?? null;
    },
    async listPublishedGalleries() {
      return fixtureGalleries
        .filter((gallery) => gallery.status === "published")
        .sort((a, b) => b.date.localeCompare(a.date));
    },
    async getPublishedGalleryBySlug(slug): Promise<CmsGalleryWithPhotos | null> {
      const gallery = fixtureGalleries.find((item) => item.status === "published" && item.slug === slug);
      if (!gallery) return null;
      return {
        gallery,
        photos: fixturePhotos
          .filter((photo) => photo.galleryId === gallery.id)
          .sort((a, b) => a.sortOrder - b.sortOrder)
      };
    }
  };
}
```

- [ ] **Step 4: Add Supabase repository interface and implementation**

Create `src/lib/cms/repository.ts`:

```ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CmsGallery, CmsGalleryWithPhotos, CmsPhoto, CmsPost, PostType } from "./types";

export type CmsRepository = {
  listPublishedPosts(type?: PostType): Promise<CmsPost[]>;
  getPublishedPostBySlug(type: PostType, slug: string): Promise<CmsPost | null>;
  listPublishedGalleries(): Promise<CmsGallery[]>;
  getPublishedGalleryBySlug(slug: string): Promise<CmsGalleryWithPhotos | null>;
};

function mapPost(row: Record<string, any>): CmsPost {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    bodyMarkdown: row.body_markdown,
    tags: row.tags ?? [],
    coverImagePath: row.cover_image_path,
    status: row.status,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapGallery(row: Record<string, any>): CmsGallery {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    location: row.location,
    date: row.date,
    tags: row.tags ?? [],
    coverPhotoId: row.cover_photo_id,
    coverImagePath: row.cover_image_path,
    status: row.status,
    sortOrder: row.sort_order,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapPhoto(row: Record<string, any>): CmsPhoto {
  return {
    id: row.id,
    galleryId: row.gallery_id,
    title: row.title,
    caption: row.caption,
    alt: row.alt,
    originalPath: row.original_path,
    displayPath: row.display_path,
    thumbnailPath: row.thumbnail_path,
    capturedAt: row.captured_at,
    camera: row.camera,
    lens: row.lens,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function createSupabaseCmsRepository(supabase: SupabaseClient): CmsRepository {
  return {
    async listPublishedPosts(type) {
      let query = supabase
        .from("posts")
        .select("*")
        .eq("status", "published")
        .order("published_at", { ascending: false });
      if (type) query = query.eq("type", type);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []).map(mapPost);
    },
    async getPublishedPostBySlug(type, slug) {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("status", "published")
        .eq("type", type)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data ? mapPost(data) : null;
    },
    async listPublishedGalleries() {
      const { data, error } = await supabase
        .from("galleries")
        .select("*")
        .eq("status", "published")
        .order("date", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(mapGallery);
    },
    async getPublishedGalleryBySlug(slug) {
      const { data: galleryRow, error: galleryError } = await supabase
        .from("galleries")
        .select("*")
        .eq("status", "published")
        .eq("slug", slug)
        .maybeSingle();
      if (galleryError) throw galleryError;
      if (!galleryRow) return null;

      const { data: photoRows, error: photosError } = await supabase
        .from("photos")
        .select("*")
        .eq("gallery_id", galleryRow.id)
        .order("sort_order", { ascending: true });
      if (photosError) throw photosError;

      return {
        gallery: mapGallery(galleryRow),
        photos: (photoRows ?? []).map(mapPhoto)
      };
    }
  };
}
```

- [ ] **Step 5: Verify repository tests pass**

Run:

```powershell
npm run test -- tests/cms.repository.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/lib/cms/fixtures.ts src/lib/cms/repository.ts tests/cms.repository.test.ts
git commit -m "feat: add cms repository reads"
```

---

### Task 7: Public Pages Read Published CMS Content

**Files:**
- Create: `src/components/EmptyState.astro`
- Modify: `src/pages/index.astro`
- Modify: `src/pages/galleries/index.astro`
- Modify: `src/pages/galleries/[slug].astro`
- Modify: `src/pages/journal/index.astro`
- Modify: `src/pages/journal/[slug].astro`
- Modify: `src/pages/notes/index.astro`
- Modify: `src/pages/notes/[slug].astro`
- Modify: `src/pages/archive.astro`
- Modify: `src/components/GalleryCard.astro`
- Modify: `src/components/PhotoGrid.astro`
- Test: `tests/e2e/site.spec.ts`

- [ ] **Step 1: Add empty state component**

Create `src/components/EmptyState.astro`:

```astro
---
const { title, message } = Astro.props as { title: string; message: string };
---
<section class="empty-state">
  <h2>{title}</h2>
  <p>{message}</p>
</section>
<style>
  .empty-state {
    border-top: 1px solid var(--line);
    padding: 28px 0;
  }

  h2 {
    font-size: 1.2rem;
    margin: 0 0 6px;
  }

  p {
    color: var(--muted);
    margin: 0;
  }
</style>
```

- [ ] **Step 2: Update GalleryCard props for CMS galleries**

Modify `src/components/GalleryCard.astro` so callers pass a final image URL:

```astro
---
import { withBase } from "../lib/urls";

const { href, title, summary, cover, meta } = Astro.props;
---
<a class="gallery-card" href={withBase(href)}>
  <img src={cover} alt="" loading="lazy" />
  <span>{meta}</span>
  <h2>{title}</h2>
  <p>{summary}</p>
</a>
```

Keep the existing `<style>` block.

- [ ] **Step 3: Update PhotoGrid props for CMS photos**

Modify the frontmatter in `src/components/PhotoGrid.astro`:

```astro
---
import { getDownloadUrl, getProcessedUrl } from "../lib/media";

type Photo = {
  title: string;
  originalPath: string | null;
  displayPath: string;
  thumbnailPath: string;
  alt: string;
};

const { photos } = Astro.props as { photos: Photo[] };
---
```

Replace the figure loop body with:

```astro
{photos.map((photo) => (
  <figure>
    <a href={getProcessedUrl(photo.displayPath)} data-lightbox>
      <img src={getProcessedUrl(photo.thumbnailPath)} alt={photo.alt} loading="lazy" />
    </a>
    <figcaption>
      <span>{photo.title}</span>
      {photo.originalPath && <a href={getDownloadUrl(photo.originalPath)} download>下载原图</a>}
    </figcaption>
  </figure>
))}
```

- [ ] **Step 4: Add repository creation helper for pages**

Create `src/lib/cms/page-data.ts`:

```ts
import { createSupabaseCmsRepository } from "./repository";
import { createCmsAdminClient } from "./supabase";

export function createPageRepository() {
  return createSupabaseCmsRepository(createCmsAdminClient());
}
```

- [ ] **Step 5: Update homepage**

Replace the data-loading frontmatter in `src/pages/index.astro`:

```astro
---
import BaseLayout from "../layouts/BaseLayout.astro";
import EmptyState from "../components/EmptyState.astro";
import GalleryCard from "../components/GalleryCard.astro";
import { createPageRepository } from "../lib/cms/page-data";
import { getProcessedUrl } from "../lib/media";
import { withBase } from "../lib/urls";

const repo = createPageRepository();
const galleries = await repo.listPublishedGalleries();
const journal = await repo.listPublishedPosts("journal");
const notes = await repo.listPublishedPosts("note");
const featured = galleries[0];
---
```

Update hero rendering:

```astro
{featured ? (
  <section class="hero">
    <img src={getProcessedUrl(featured.coverImagePath ?? "")} alt="" />
    <div class="hero-copy">
      <p class="eyebrow">精选摄影记录</p>
      <h1>{featured.title}</h1>
      <p>{featured.summary}</p>
      <a href={withBase(`/galleries/${featured.slug}/`)}>查看记录</a>
    </div>
  </section>
) : (
  <section class="container section">
    <EmptyState title="暂无已发布内容" message="登录后台发布相册后，首页会显示精选摄影记录。" />
  </section>
)}
```

Update gallery card loop:

```astro
{galleries.map((gallery) => (
  <GalleryCard href={`/galleries/${gallery.slug}/`} title={gallery.title} summary={gallery.summary} cover={getProcessedUrl(gallery.coverImagePath ?? "")} meta={`${gallery.location} / ${gallery.date}`} />
))}
```

Update journal/notes links:

```astro
{journal.slice(0, 3).map((entry) => <p><a href={withBase(`/journal/${entry.slug}/`)}>{entry.title}</a></p>)}
{notes.slice(0, 3).map((entry) => <p><a href={withBase(`/notes/${entry.slug}/`)}>{entry.title}</a></p>)}
```

- [ ] **Step 6: Update list and detail pages**

For each public page, use `createPageRepository()` instead of `getCollection()`.

For `src/pages/journal/[slug].astro`, remove `getStaticPaths()` and use:

```astro
---
import ArticleBody from "../../components/ArticleBody.astro";
import ArticleLayout from "../../layouts/ArticleLayout.astro";
import { createPageRepository } from "../../lib/cms/page-data";
import { renderMarkdown } from "../../lib/cms/markdown";

const repo = createPageRepository();
const entry = await repo.getPublishedPostBySlug("journal", Astro.params.slug ?? "");
if (!entry) return Astro.redirect("/journal/");
const html = renderMarkdown(entry.bodyMarkdown);
---
<ArticleLayout title={entry.title} summary={entry.summary} date={entry.publishedAt ?? entry.createdAt}>
  <ArticleBody html={html} />
</ArticleLayout>
```

For `src/pages/notes/[slug].astro`, remove `getStaticPaths()` and use:

```astro
---
import ArticleBody from "../../components/ArticleBody.astro";
import ArticleLayout from "../../layouts/ArticleLayout.astro";
import { createPageRepository } from "../../lib/cms/page-data";
import { renderMarkdown } from "../../lib/cms/markdown";

const repo = createPageRepository();
const entry = await repo.getPublishedPostBySlug("note", Astro.params.slug ?? "");
if (!entry) return Astro.redirect("/notes/");
const html = renderMarkdown(entry.bodyMarkdown);
---
<ArticleLayout title={entry.title} summary={entry.summary} date={entry.publishedAt ?? entry.createdAt}>
  <ArticleBody html={html} />
</ArticleLayout>
```

For `src/pages/galleries/[slug].astro`, remove `getStaticPaths()` and use:

```astro
---
import BaseLayout from "../../layouts/BaseLayout.astro";
import Lightbox from "../../components/Lightbox.astro";
import PhotoGrid from "../../components/PhotoGrid.astro";
import { createPageRepository } from "../../lib/cms/page-data";

const repo = createPageRepository();
const result = await repo.getPublishedGalleryBySlug(Astro.params.slug ?? "");
if (!result) return Astro.redirect("/galleries/");
const { gallery, photos } = result;
---
<BaseLayout title={`${gallery.title} | 高山之上`} description={gallery.summary}>
  <article class="container section">
    <p class="eyebrow">{gallery.location} / {gallery.date}</p>
    <h1>{gallery.title}</h1>
    <p class="summary">{gallery.summary}</p>
    <PhotoGrid photos={photos} />
  </article>
  <Lightbox />
</BaseLayout>
```

- [ ] **Step 7: Update site E2E expectations**

Modify `tests/e2e/site.spec.ts` to seed CMS data before running or to run against a local Supabase project with the seeded content from Task 12. Keep these assertions:

```ts
await expect(page.getByRole("heading", { level: 1, name: "上海夜色" })).toBeVisible();
await expect(page.getByRole("link", { name: "查看记录" })).toBeVisible();
```

- [ ] **Step 8: Verify public build**

Run:

```powershell
npm run check
npm run test
npm run build
```

Expected: all commands pass when Supabase env vars point to a project containing seed data.

- [ ] **Step 9: Commit**

Run:

```powershell
git add src tests
git commit -m "feat: read public pages from cms"
```

---

### Task 8: Auth Endpoints and Admin Shell

**Files:**
- Create: `src/pages/api/auth/signin.ts`
- Create: `src/pages/api/auth/signout.ts`
- Create: `src/pages/admin/login.astro`
- Create: `src/components/admin/AdminLayout.astro`
- Create: `src/pages/admin/index.astro`
- Create: `tests/e2e/admin.spec.ts`

- [ ] **Step 1: Add auth sign-in endpoint**

Create `src/pages/api/auth/signin.ts`:

```ts
import type { APIRoute } from "astro";
import { isAdminEmail } from "../../../lib/cms/auth";
import { createCmsServerClient } from "../../../lib/cms/supabase";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const formData = await request.formData();
  const email = formData.get("email")?.toString() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  if (!email || !password) {
    return new Response("邮箱和密码必填", { status: 400 });
  }

  if (!isAdminEmail(email)) {
    return new Response("该邮箱不是管理员", { status: 403 });
  }

  const supabase = createCmsServerClient(request, cookies);
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return new Response(error.message, { status: 401 });
  }

  return redirect("/admin/");
};
```

- [ ] **Step 2: Add sign-out endpoint**

Create `src/pages/api/auth/signout.ts`:

```ts
import type { APIRoute } from "astro";
import { createCmsServerClient } from "../../../lib/cms/supabase";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const supabase = createCmsServerClient(request, cookies);
  await supabase.auth.signOut();
  return redirect("/admin/login/");
};
```

- [ ] **Step 3: Add admin login page**

Create `src/pages/admin/login.astro`:

```astro
---
import BaseLayout from "../../layouts/BaseLayout.astro";
---
<BaseLayout title="后台登录 | 高山之上">
  <section class="admin-login">
    <form method="post" action="/api/auth/signin">
      <h1>后台登录</h1>
      <label>
        邮箱
        <input name="email" type="email" autocomplete="email" required />
      </label>
      <label>
        密码
        <input name="password" type="password" autocomplete="current-password" required />
      </label>
      <button type="submit">登录</button>
    </form>
  </section>
</BaseLayout>
<style>
  .admin-login {
    display: grid;
    min-height: 70vh;
    place-items: center;
  }

  form {
    border: 1px solid var(--line);
    border-radius: 6px;
    display: grid;
    gap: 16px;
    padding: 28px;
    width: min(420px, calc(100vw - 32px));
  }

  label {
    display: grid;
    gap: 6px;
  }

  input,
  button {
    font: inherit;
    padding: 10px 12px;
  }
 </style>
```

- [ ] **Step 4: Add admin layout**

Create `src/components/admin/AdminLayout.astro`:

```astro
---
const { title } = Astro.props as { title: string };
const links = [
  { href: "/admin/", label: "概览" },
  { href: "/admin/posts/", label: "内容" },
  { href: "/admin/galleries/", label: "相册" },
  { href: "/admin/media/", label: "媒体" },
  { href: "/admin/settings/", label: "设置" }
];
---
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{title}</title>
  </head>
  <body>
    <aside>
      <a class="brand" href="/admin/">高山之上 CMS</a>
      <nav aria-label="后台导航">
        {links.map((link) => <a href={link.href}>{link.label}</a>)}
      </nav>
      <form method="post" action="/api/auth/signout">
        <button type="submit">退出</button>
      </form>
    </aside>
    <main>
      <slot />
    </main>
  </body>
</html>
<style>
  body {
    color: #191916;
    display: grid;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    grid-template-columns: 220px 1fr;
    margin: 0;
    min-height: 100vh;
  }

  aside {
    border-right: 1px solid #deded6;
    padding: 24px;
  }

  main {
    padding: 28px;
  }

  nav {
    display: grid;
    gap: 10px;
    margin: 28px 0;
  }

  a {
    color: inherit;
  }

  .brand {
    font-weight: 700;
    text-decoration: none;
  }

  @media (max-width: 760px) {
    body {
      grid-template-columns: 1fr;
    }

    aside {
      border-bottom: 1px solid #deded6;
      border-right: 0;
    }
  }
</style>
```

- [ ] **Step 5: Add protected admin index**

Create `src/pages/admin/index.astro`:

```astro
---
import AdminLayout from "../../components/admin/AdminLayout.astro";
import { requireAdmin } from "../../lib/cms/auth";

try {
  await requireAdmin(Astro.request, Astro.cookies);
} catch {
  return Astro.redirect("/admin/login/");
}
---
<AdminLayout title="后台 | 高山之上">
  <h1>内容工作台</h1>
  <p>从左侧进入内容、相册、媒体和设置。</p>
</AdminLayout>
```

- [ ] **Step 6: Add admin E2E smoke test**

Create `tests/e2e/admin.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("admin redirects unauthenticated users to login", async ({ page }) => {
  await page.goto("/admin/");
  await expect(page).toHaveURL(/\/admin\/login\/$/);
  await expect(page.getByRole("heading", { name: "后台登录" })).toBeVisible();
});
```

- [ ] **Step 7: Verify admin shell**

Run:

```powershell
npm run check
npm run test:e2e -- tests/e2e/admin.spec.ts
```

Expected: check passes and unauthenticated `/admin/` redirects to `/admin/login/`.

- [ ] **Step 8: Commit**

Run:

```powershell
git add src/pages/api/auth src/pages/admin src/components/admin tests/e2e/admin.spec.ts
git commit -m "feat: add cms admin shell"
```

---

### Task 9: Admin Post Mutations and Editor

**Files:**
- Create: `src/lib/cms/mutations.ts`
- Create: `src/components/admin/PostEditor.astro`
- Create: `src/pages/admin/posts/index.astro`
- Create: `src/pages/admin/posts/new.astro`
- Create: `src/pages/admin/posts/[id].astro`
- Create: `src/pages/api/admin/posts.ts`
- Test: `tests/cms.validation.test.ts`

- [ ] **Step 1: Add mutation functions**

Create `src/lib/cms/mutations.ts`:

```ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CmsPost, PostType } from "./types";
import { assertPublishablePost, normalizeSlug } from "./validation";

type PostInput = {
  id?: string;
  type: PostType;
  title: string;
  slug: string;
  summary: string;
  bodyMarkdown: string;
  tags: string[];
  coverImagePath: string | null;
  status: "draft" | "published";
};

function postRow(input: PostInput) {
  const status = input.status;
  const post: CmsPost = {
    id: input.id ?? "new",
    type: input.type,
    title: input.title.trim(),
    slug: normalizeSlug(input.slug || input.title),
    summary: input.summary.trim(),
    bodyMarkdown: input.bodyMarkdown,
    tags: input.tags,
    coverImagePath: input.coverImagePath,
    status,
    publishedAt: status === "published" ? new Date().toISOString() : null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  if (status === "published") assertPublishablePost(post);
  return {
    type: post.type,
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    body_markdown: post.bodyMarkdown,
    tags: post.tags,
    cover_image_path: post.coverImagePath,
    status: post.status,
    published_at: post.publishedAt
  };
}

export async function savePost(supabase: SupabaseClient, input: PostInput): Promise<string> {
  if (input.id) {
    const { data, error } = await supabase.from("posts").update(postRow(input)).eq("id", input.id).select("id").single();
    if (error) throw error;
    return data.id;
  }

  const { data, error } = await supabase.from("posts").insert(postRow(input)).select("id").single();
  if (error) throw error;
  return data.id;
}
```

- [ ] **Step 2: Add posts API route**

Create `src/pages/api/admin/posts.ts`:

```ts
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { savePost } from "../../../lib/cms/mutations";
import { createCmsAdminClient } from "../../../lib/cms/supabase";
import type { PostType } from "../../../lib/cms/types";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  try {
    await requireAdmin(request, cookies);
  } catch {
    return new Response("Forbidden", { status: 403 });
  }

  const form = await request.formData();
  const tags = (form.get("tags")?.toString() ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  const id = await savePost(createCmsAdminClient(), {
    id: form.get("id")?.toString() || undefined,
    type: (form.get("type")?.toString() || "journal") as PostType,
    title: form.get("title")?.toString() ?? "",
    slug: form.get("slug")?.toString() ?? "",
    summary: form.get("summary")?.toString() ?? "",
    bodyMarkdown: form.get("bodyMarkdown")?.toString() ?? "",
    tags,
    coverImagePath: form.get("coverImagePath")?.toString() || null,
    status: form.get("intent")?.toString() === "publish" ? "published" : "draft"
  });

  return redirect(`/admin/posts/${id}/`);
};
```

- [ ] **Step 3: Add PostEditor component**

Create `src/components/admin/PostEditor.astro`:

```astro
---
import type { CmsPost } from "../../lib/cms/types";

const { post } = Astro.props as { post?: CmsPost };
---
<form class="editor" method="post" action="/api/admin/posts">
  {post && <input type="hidden" name="id" value={post.id} />}
  <label>标题<input name="title" value={post?.title ?? ""} required /></label>
  <label>Slug<input name="slug" value={post?.slug ?? ""} /></label>
  <label>
    类型
    <select name="type">
      <option value="journal" selected={post?.type !== "note"}>随笔</option>
      <option value="note" selected={post?.type === "note"}>笔记</option>
    </select>
  </label>
  <label>摘要<textarea name="summary">{post?.summary ?? ""}</textarea></label>
  <label>标签<input name="tags" value={(post?.tags ?? []).join(", ")} /></label>
  <label>封面图路径<input name="coverImagePath" value={post?.coverImagePath ?? ""} /></label>
  <label>Markdown 正文<textarea class="markdown" name="bodyMarkdown" required>{post?.bodyMarkdown ?? ""}</textarea></label>
  <div class="actions">
    <button name="intent" value="draft" type="submit">保存草稿</button>
    <button name="intent" value="publish" type="submit">发布</button>
    {post && <a href={`/preview/posts/${post.id}/`}>预览</a>}
  </div>
</form>
<style>
  .editor {
    display: grid;
    gap: 14px;
    max-width: 920px;
  }

  label {
    display: grid;
    gap: 6px;
  }

  input,
  select,
  textarea,
  button {
    font: inherit;
    padding: 10px 12px;
  }

  .markdown {
    min-height: 360px;
  }

  .actions {
    display: flex;
    gap: 12px;
  }
</style>
```

- [ ] **Step 4: Add admin post pages**

Create `src/pages/admin/posts/new.astro`:

```astro
---
import AdminLayout from "../../../components/admin/AdminLayout.astro";
import PostEditor from "../../../components/admin/PostEditor.astro";
import { requireAdmin } from "../../../lib/cms/auth";

try {
  await requireAdmin(Astro.request, Astro.cookies);
} catch {
  return Astro.redirect("/admin/login/");
}
---
<AdminLayout title="新建内容 | 高山之上">
  <h1>新建内容</h1>
  <PostEditor />
</AdminLayout>
```

Create `src/pages/admin/posts/index.astro` with a protected list that queries `posts` through `createCmsAdminClient()`.

Create `src/pages/admin/posts/[id].astro` with a protected edit form that fetches the post by `id` and passes it to `<PostEditor post={post} />`.

- [ ] **Step 5: Verify post editor**

Run:

```powershell
npm run check
npm run test
```

Expected: check and unit tests pass.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/lib/cms/mutations.ts src/components/admin/PostEditor.astro src/pages/admin/posts src/pages/api/admin/posts.ts
git commit -m "feat: add cms post editor"
```

---

### Task 10: Gallery Mutations, Upload, and Editor

**Files:**
- Modify: `src/lib/cms/mutations.ts`
- Create: `src/lib/cms/storage.ts`
- Create: `src/components/admin/GalleryEditor.astro`
- Create: `src/pages/admin/galleries/index.astro`
- Create: `src/pages/admin/galleries/new.astro`
- Create: `src/pages/admin/galleries/[id].astro`
- Create: `src/pages/admin/media/index.astro`
- Create: `src/pages/api/admin/galleries.ts`
- Create: `src/pages/api/admin/photos.ts`
- Create: `src/pages/api/admin/upload.ts`

- [ ] **Step 1: Add storage helpers**

Create `src/lib/cms/storage.ts`:

```ts
import type { SupabaseClient } from "@supabase/supabase-js";

export function mediaObjectPath(prefix: string, filename: string): string {
  const safeName = filename.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
  return `${prefix}/${Date.now()}-${safeName}`;
}

export function getStoragePublicUrl(supabase: SupabaseClient, bucket: string, path: string): string {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
```

- [ ] **Step 2: Extend mutations for galleries**

Add functions to `src/lib/cms/mutations.ts`:

```ts
import type { CmsGalleryWithPhotos, CmsPhoto } from "./types";
import { assertPublishableGallery } from "./validation";

export async function saveGallery(
  supabase: SupabaseClient,
  input: {
    id?: string;
    title: string;
    slug: string;
    summary: string;
    location: string;
    date: string;
    tags: string[];
    coverImagePath: string | null;
    status: "draft" | "published";
    photos: CmsPhoto[];
  }
): Promise<string> {
  const row = {
    title: input.title.trim(),
    slug: normalizeSlug(input.slug || input.title),
    summary: input.summary.trim(),
    location: input.location.trim(),
    date: input.date,
    tags: input.tags,
    cover_image_path: input.coverImagePath,
    status: input.status,
    published_at: input.status === "published" ? new Date().toISOString() : null
  };

  if (input.status === "published") {
    assertPublishableGallery({
      gallery: {
        id: input.id ?? "new",
        title: row.title,
        slug: row.slug,
        summary: row.summary,
        location: row.location,
        date: row.date,
        tags: row.tags,
        coverPhotoId: null,
        coverImagePath: row.cover_image_path,
        status: row.status,
        sortOrder: 0,
        publishedAt: row.published_at,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      photos: input.photos
    });
  }

  if (input.id) {
    const { data, error } = await supabase.from("galleries").update(row).eq("id", input.id).select("id").single();
    if (error) throw error;
    return data.id;
  }

  const { data, error } = await supabase.from("galleries").insert(row).select("id").single();
  if (error) throw error;
  return data.id;
}
```

- [ ] **Step 3: Add upload API**

Create `src/pages/api/admin/upload.ts`:

```ts
import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { mediaObjectPath } from "../../../lib/cms/storage";
import { createCmsAdminClient } from "../../../lib/cms/supabase";

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    await requireAdmin(request, cookies);
  } catch {
    return new Response("Forbidden", { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return new Response("Missing file", { status: 400 });
  }

  const supabase = createCmsAdminClient();
  const path = mediaObjectPath("uploads", file.name);
  const { error } = await supabase.storage.from("display").upload(path, file, {
    contentType: file.type,
    upsert: false
  });
  if (error) return new Response(error.message, { status: 500 });

  const publicUrl = supabase.storage.from("display").getPublicUrl(path).data.publicUrl;
  return Response.json({ bucket: "display", path, publicUrl });
};
```

- [ ] **Step 4: Add gallery editor pages and APIs**

Implement gallery pages with the same protection pattern as posts:

- `/admin/galleries/`: list galleries.
- `/admin/galleries/new/`: create gallery draft.
- `/admin/galleries/[id]/`: edit gallery metadata and photo rows.
- `/api/admin/galleries`: save gallery metadata.
- `/api/admin/photos`: save photo rows and sort order.
- `/admin/media/`: list files from the `display` bucket.

Use this exact form field convention:

```text
title
slug
summary
location
date
tags
coverImagePath
intent=draft|publish
```

Use this exact photo field convention for repeated rows:

```text
photoId[]
photoTitle[]
photoCaption[]
photoAlt[]
photoDisplayPath[]
photoThumbnailPath[]
photoOriginalPath[]
photoSortOrder[]
```

- [ ] **Step 5: Verify gallery admin compiles**

Run:

```powershell
npm run check
npm run test
```

Expected: check and tests pass.

- [ ] **Step 6: Commit**

Run:

```powershell
git add src/lib/cms/storage.ts src/lib/cms/mutations.ts src/components/admin/GalleryEditor.astro src/pages/admin/galleries src/pages/admin/media src/pages/api/admin/galleries.ts src/pages/api/admin/photos.ts src/pages/api/admin/upload.ts
git commit -m "feat: add cms gallery editor"
```

---

### Task 11: Preview Routes

**Files:**
- Create: `src/pages/preview/posts/[id].astro`
- Create: `src/pages/preview/galleries/[id].astro`
- Modify: `tests/e2e/admin.spec.ts`

- [ ] **Step 1: Add post preview page**

Create `src/pages/preview/posts/[id].astro`:

```astro
---
import ArticleBody from "../../../components/ArticleBody.astro";
import ArticleLayout from "../../../layouts/ArticleLayout.astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { renderMarkdown } from "../../../lib/cms/markdown";
import { createCmsAdminClient } from "../../../lib/cms/supabase";

try {
  await requireAdmin(Astro.request, Astro.cookies);
} catch {
  return Astro.redirect("/admin/login/");
}

const supabase = createCmsAdminClient();
const { data: post, error } = await supabase.from("posts").select("*").eq("id", Astro.params.id).maybeSingle();
if (error || !post) return Astro.redirect("/admin/posts/");
const html = renderMarkdown(post.body_markdown ?? "");
---
<ArticleLayout title={`预览：${post.title}`} summary={post.summary} date={post.published_at ?? post.created_at}>
  <ArticleBody html={html} />
</ArticleLayout>
```

- [ ] **Step 2: Add gallery preview page**

Create `src/pages/preview/galleries/[id].astro`:

```astro
---
import BaseLayout from "../../../layouts/BaseLayout.astro";
import Lightbox from "../../../components/Lightbox.astro";
import PhotoGrid from "../../../components/PhotoGrid.astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { createCmsAdminClient } from "../../../lib/cms/supabase";

try {
  await requireAdmin(Astro.request, Astro.cookies);
} catch {
  return Astro.redirect("/admin/login/");
}

const supabase = createCmsAdminClient();
const { data: gallery, error } = await supabase.from("galleries").select("*").eq("id", Astro.params.id).maybeSingle();
if (error || !gallery) return Astro.redirect("/admin/galleries/");
const { data: photos } = await supabase.from("photos").select("*").eq("gallery_id", gallery.id).order("sort_order", { ascending: true });
const mappedPhotos = (photos ?? []).map((photo) => ({
  id: photo.id,
  galleryId: photo.gallery_id,
  title: photo.title,
  caption: photo.caption,
  alt: photo.alt,
  originalPath: photo.original_path,
  displayPath: photo.display_path,
  thumbnailPath: photo.thumbnail_path,
  capturedAt: photo.captured_at,
  camera: photo.camera,
  lens: photo.lens,
  sortOrder: photo.sort_order,
  createdAt: photo.created_at,
  updatedAt: photo.updated_at
}));
---
<BaseLayout title={`预览：${gallery.title}`} description={gallery.summary}>
  <article class="container section">
    <p class="eyebrow">{gallery.location} / {gallery.date}</p>
    <h1>{gallery.title}</h1>
    <p class="summary">{gallery.summary}</p>
    <PhotoGrid photos={mappedPhotos} />
  </article>
  <Lightbox />
</BaseLayout>
```

- [ ] **Step 3: Add unauthenticated preview E2E test**

Append to `tests/e2e/admin.spec.ts`:

```ts
test("preview redirects unauthenticated users to login", async ({ page }) => {
  await page.goto("/preview/posts/00000000-0000-0000-0000-000000000000/");
  await expect(page).toHaveURL(/\/admin\/login\/$/);
});
```

- [ ] **Step 4: Verify preview routes**

Run:

```powershell
npm run check
npm run test:e2e -- tests/e2e/admin.spec.ts
```

Expected: unauthenticated preview redirects to login.

- [ ] **Step 5: Commit**

Run:

```powershell
git add src/pages/preview tests/e2e/admin.spec.ts
git commit -m "feat: add cms preview routes"
```

---

### Task 12: Migration, Seed, and Check Scripts

**Files:**
- Create: `scripts/cms-migrate.ts`
- Create: `scripts/cms-seed.ts`
- Create: `scripts/cms-check.ts`
- Create: `tests/cms.migration.test.ts`
- Modify: `package.json`

- [ ] **Step 1: Write failing migration parser test**

Create `tests/cms.migration.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseTags } from "../scripts/cms-migrate";

describe("CMS migration helpers", () => {
  it("normalizes comma tags", () => {
    expect(parseTags("城市, 夜景,城市")).toEqual(["城市", "夜景"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```powershell
npm run test -- tests/cms.migration.test.ts
```

Expected: FAIL because `scripts/cms-migrate.ts` does not exist.

- [ ] **Step 3: Add migration script helpers and entrypoint**

Create `scripts/cms-migrate.ts`:

```ts
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import yaml from "js-yaml";
import { createClient } from "@supabase/supabase-js";

export function parseTags(value: unknown): string[] {
  const tags = Array.isArray(value) ? value : String(value ?? "").split(",");
  return Array.from(new Set(tags.map((tag) => String(tag).trim()).filter(Boolean)));
}

async function main() {
  const supabaseUrl = process.env.PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !secretKey) throw new Error("Missing Supabase migration environment variables");

  const supabase = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const journalDir = path.join(process.cwd(), "src/content/journal");
  const noteDir = path.join(process.cwd(), "src/content/notes");
  const galleryDir = path.join(process.cwd(), "src/content/galleries");

  for (const [type, dir] of [["journal", journalDir], ["note", noteDir]] as const) {
    const files = await fs.readdir(dir);
    for (const file of files.filter((name) => name.endsWith(".md") || name.endsWith(".mdx"))) {
      const fullPath = path.join(dir, file);
      const parsed = matter(await fs.readFile(fullPath, "utf8"));
      const slug = file.replace(/\.(md|mdx)$/i, "");
      const { error } = await supabase.from("posts").upsert(
        {
          type,
          title: parsed.data.title,
          slug,
          summary: parsed.data.summary ?? parsed.data.topic ?? "",
          body_markdown: parsed.content.trim(),
          tags: parseTags(parsed.data.tags),
          cover_image_path: parsed.data.cover ?? null,
          status: "published",
          published_at: `${parsed.data.date}T00:00:00.000Z`
        },
        { onConflict: "type,slug" }
      );
      if (error) throw error;
    }
  }

  const galleryFiles = await fs.readdir(galleryDir);
  for (const file of galleryFiles.filter((name) => name.endsWith(".yml") || name.endsWith(".yaml"))) {
    const fullPath = path.join(galleryDir, file);
    const data = yaml.load(await fs.readFile(fullPath, "utf8")) as Record<string, any>;
    const slug = file.replace(/\.(yml|yaml)$/i, "");
    const { data: gallery, error } = await supabase
      .from("galleries")
      .upsert(
        {
          title: data.title,
          slug,
          summary: data.summary,
          location: data.location,
          date: data.date,
          tags: parseTags(data.tags),
          cover_image_path: data.cover,
          status: "published",
          published_at: `${data.date}T00:00:00.000Z`
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();
    if (error) throw error;

    for (const [index, photo] of (data.photos ?? []).entries()) {
      const { error: photoError } = await supabase.from("photos").upsert({
        gallery_id: gallery.id,
        title: photo.title,
        caption: "",
        alt: photo.alt,
        original_path: photo.original,
        display_path: photo.display,
        thumbnail_path: photo.thumbnail,
        captured_at: photo.capturedAt,
        camera: photo.camera ?? null,
        lens: photo.lens ?? null,
        sort_order: index
      });
      if (photoError) throw photoError;
    }
  }

  console.log("CMS migration complete");
}

if (process.argv[1]?.endsWith("cms-migrate.ts")) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
```

- [ ] **Step 4: Add seed and check scripts**

Create `scripts/cms-seed.ts` to insert the fixture content from `src/lib/cms/fixtures.ts` into Supabase.

Create `scripts/cms-check.ts` to query duplicate slugs, galleries without photos, and photos missing display paths. The script must exit with code `1` if any check fails and print a clear line per failure.

- [ ] **Step 5: Verify migration tests**

Run:

```powershell
npm run test -- tests/cms.migration.test.ts
npm run cms:check
```

Expected: test passes; `cms:check` passes against seeded data or exits with clear failures against incomplete data.

- [ ] **Step 6: Commit**

Run:

```powershell
git add scripts/cms-migrate.ts scripts/cms-seed.ts scripts/cms-check.ts tests/cms.migration.test.ts package.json
git commit -m "feat: add cms migration scripts"
```

---

### Task 13: Settings Page and Site Metadata

**Files:**
- Create: `src/pages/admin/settings.astro`
- Modify: `src/data/site.ts`
- Modify: `src/layouts/BaseLayout.astro`

- [ ] **Step 1: Keep static metadata as first-version source**

Modify `src/data/site.ts`:

```ts
export const site = {
  title: "高山之上",
  description: "用于记录摄影作品、随笔和笔记的个人博客。",
  author: "16029",
  mediaBaseUrl: "",
  adminEmail: import.meta.env.ADMIN_EMAIL
};
```

- [ ] **Step 2: Add settings page**

Create `src/pages/admin/settings.astro`:

```astro
---
import AdminLayout from "../../components/admin/AdminLayout.astro";
import { site } from "../../data/site";
import { requireAdmin } from "../../lib/cms/auth";

try {
  await requireAdmin(Astro.request, Astro.cookies);
} catch {
  return Astro.redirect("/admin/login/");
}
---
<AdminLayout title="设置 | 高山之上">
  <h1>设置</h1>
  <dl>
    <dt>站点标题</dt>
    <dd>{site.title}</dd>
    <dt>站点简介</dt>
    <dd>{site.description}</dd>
    <dt>管理员邮箱</dt>
    <dd>{site.adminEmail}</dd>
  </dl>
  <p>第一版设置页只展示当前配置，正式编辑站点设置放到后续增强。</p>
</AdminLayout>
```

- [ ] **Step 3: Verify settings page compiles**

Run:

```powershell
npm run check
```

Expected: PASS.

- [ ] **Step 4: Commit**

Run:

```powershell
git add src/data/site.ts src/pages/admin/settings.astro src/layouts/BaseLayout.astro
git commit -m "feat: expose cms settings page"
```

---

### Task 14: End-to-End Verification and Regression Cleanup

**Files:**
- Modify: `tests/e2e/site.spec.ts`
- Modify: `tests/e2e/admin.spec.ts`
- Modify: any files needed to fix test failures from Tasks 1-13

- [ ] **Step 1: Run full local verification**

Run:

```powershell
npm run check
npm run test
npm run build
```

Expected: all commands pass.

- [ ] **Step 2: Start dev server**

Run:

```powershell
npm run dev
```

Expected: Astro dev server starts, usually on `http://localhost:4321`.

- [ ] **Step 3: Run Playwright tests**

In another terminal:

```powershell
npm run test:e2e
```

Expected: public site smoke tests and unauthenticated admin protection tests pass.

- [ ] **Step 4: Manually verify key flows**

Open `http://localhost:4321` and verify:

```text
Home page renders published gallery.
Gallery detail renders photo grid.
Journal and notes pages render CMS posts.
/admin redirects to /admin/login when logged out.
/preview/posts/<id> redirects to /admin/login when logged out.
```

After logging in with the configured Supabase admin account, verify:

```text
/admin loads the workbench.
New post can be saved as draft.
Draft post preview opens.
Post can be published.
Published post appears on the public list.
New gallery can be saved with at least one uploaded image.
Published gallery appears on the public gallery list.
```

- [ ] **Step 5: Commit final fixes**

Run:

```powershell
git status --short
git add src tests scripts package.json package-lock.json astro.config.mjs supabase/schema.sql
git commit -m "test: verify cms first version"
```

If there are no changes after verification, skip the commit and record that no cleanup was needed.

---

### Task 15: Deployment Handoff

**Files:**
- Modify: `README.md`
- Create: `docs/supabase-cms-deployment.md`

- [ ] **Step 1: Document Supabase setup**

Create `docs/supabase-cms-deployment.md`:

```md
# Supabase CMS Deployment

## Supabase

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor.
3. Enable email/password auth.
4. Create the administrator user with the email configured in `ADMIN_EMAIL`.
5. Confirm buckets exist:
   - `display`, public
   - `originals`, private

## Environment Variables

Set these in local `.env` and in Vercel:

- `PUBLIC_SUPABASE_URL`
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `ADMIN_EMAIL`
- `SITE_URL`

## Migration

Run:

```powershell
npm run cms:migrate
npm run cms:check
```

## Vercel

1. Connect the GitHub repository to Vercel.
2. Set the environment variables above.
3. Build command: `npm run build`.
4. Output is managed by the Astro Vercel adapter.
```

- [ ] **Step 2: Update README**

Add a `CMS 管理` section to `README.md`:

```md
## CMS 管理

第一版 CMS 使用 Astro Server + Supabase。日常内容发布流程：

1. 登录 `/admin`。
2. 创建或编辑文章、笔记或相册。
3. 保存草稿。
4. 打开预览。
5. 发布。

本地和部署配置见 `docs/supabase-cms-deployment.md`。
```

- [ ] **Step 3: Verify docs are included**

Run:

```powershell
git status --short
```

Expected: only `README.md` and `docs/supabase-cms-deployment.md` changed.

- [ ] **Step 4: Commit**

Run:

```powershell
git add README.md docs/supabase-cms-deployment.md
git commit -m "docs: add cms deployment guide"
```

---

## Self-Review

- Spec coverage: The plan covers Astro server deployment, Supabase Auth/Database/Storage, single-admin `/admin`, posts and galleries, Markdown preview, public page migration, protected previews, migration scripts, tests, and deployment documentation.
- Known implementation boundary: Full automatic image resizing, role permissions, comments, search, scheduled publishing, and version history are intentionally excluded per the approved design.
- Placeholder scan: The plan avoids open placeholders. Task 10 allows grouped page/API implementation because the exact field contract and file targets are specified; execute it as one bounded gallery admin task.
- Type consistency: CMS types use camelCase in application code and map to snake_case Supabase rows in repository/mutation boundaries.
