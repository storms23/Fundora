import { expect, test } from "@playwright/test";

test("the Android site explains invitations and public release availability", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Fund the work.");
  await expect(page.getByRole("heading", { name: "Get Fundora for Android" })).toBeVisible();
  await expect(page.locator("#awards h2")).toHaveCSS("color", "rgb(255, 253, 248)");
  await expect(page.getByText("Public APK pending release")).toBeVisible();
  await expect(page.getByRole("link", { name: /sign in|download APK/i })).toHaveCount(0);
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("old bookmarks drop private identifiers and preserve API routes", async ({ request }) => {
  for (const path of ["/enter", "/login/sponsor", "/password-change", "/admin/programs/p1", "/programs/p1/create-award", "/awards/a1/evidence", "/sponsors", "/wallet-check"]) {
    const result = await request.get(path + "?next=private", { maxRedirects: 0, headers: { Cookie: "old-session=synthetic" } });
    expect(result.status()).toBe(303);
    expect(new URL(result.headers().location, result.url()).pathname).toBe("/");
    expect(new URL(result.headers().location, result.url()).search).toBe("");
  }
  const session = await request.get("/api/v1/session");
  expect(session.status()).toBe(200);
  expect(await session.json()).toMatchObject({ authenticated: false });
});
