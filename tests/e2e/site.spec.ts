import { expect, test } from "@playwright/test";

test("home page shows photography-first content", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "高山之上" })).toBeVisible();
  await expect(page.getByText("一个记录光影、知识与爱的个人博客")).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "主导航" }).getByRole("link", { name: "摄影记录" })
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Shanghai Night" })).toBeVisible();
  await expect(page.getByRole("link", { name: "查看记录" })).toBeVisible();
});

test("gallery page hides original download links on public pages", async ({ page }) => {
  await page.goto("/galleries/shanghai-night/");
  await expect(page.getByRole("heading", { level: 1, name: "Shanghai Night" })).toBeVisible();
  await expect(page.getByRole("link", { name: "下载原图" })).toHaveCount(0);
});

test("mobile navigation remains visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "主导航" })).toBeVisible();
});
