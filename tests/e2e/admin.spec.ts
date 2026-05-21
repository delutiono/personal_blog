import { expect, test } from "@playwright/test";

test("admin redirects unauthenticated users to login", async ({ page }) => {
  await page.goto("/admin/");
  await expect(page).toHaveURL(/\/admin\/login\/$/);
  await expect(page.getByRole("heading", { name: "后台登录" })).toBeVisible();
});

test("preview redirects unauthenticated users to login", async ({ page }) => {
  await page.goto("/preview/posts/00000000-0000-0000-0000-000000000000/");
  await expect(page).toHaveURL(/\/admin\/login\/$/);
});
