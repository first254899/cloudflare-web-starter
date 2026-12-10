import { expect, test } from "@playwright/test";

test("loads the built static Pages profile", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Cloudflare Pages starter" }),
  ).toBeVisible();
});
