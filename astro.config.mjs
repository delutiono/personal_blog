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
