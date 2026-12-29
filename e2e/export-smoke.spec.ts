import { expect, test } from "@playwright/test";

test.describe("PNG export smoke", () => {
  test("representative cards export non-blank PNGs", async ({ page }) => {
    await page.goto("/export-smoke.html", { waitUntil: "networkidle" });

    const status = page.locator("html[data-export-smoke='pass']");
    await expect(status).toBeVisible({ timeout: 120_000 });

    const result = await page.evaluate(() => window.__EXPORT_SMOKE_RESULT__);
    expect(result?.ok).toBe(true);
    expect(result?.cases.length).toBeGreaterThan(0);
    for (const c of result?.cases ?? []) {
      expect(c.ok, `${c.id}: ${c.error ?? "failed"}`).toBe(true);
      expect(c.byteLength ?? 0).toBeGreaterThan(6_000);
    }
  });
});