import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  webServer: {
    command: "npm run dev -- --host 127.0.0.1",
    env: {
      ADMIN_EMAIL: process.env.ADMIN_EMAIL ?? "admin@example.com",
      CMS_DATA_SOURCE: process.env.CMS_DATA_SOURCE ?? "fixture",
      PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "test-publishable-key",
      PUBLIC_SUPABASE_URL: process.env.PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY ?? "test-secret-key",
    },
    url: "http://127.0.0.1:4321/admin/login/",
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
