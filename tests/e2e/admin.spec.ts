import { expect, test } from "@playwright/test";

test("admin redirects unauthenticated users to login", async ({ page }) => {
  await page.goto("/admin/");
  await expect(page).toHaveURL(/\/admin\/login\/$/);
  await expect(page.getByRole("heading", { name: "后台登录" })).toBeVisible();
});
