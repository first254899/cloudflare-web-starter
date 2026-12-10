import { expect, test } from "@playwright/test";

test("reports the Worker status from the built frontend", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Cloudflare Web Starter" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("API online");
});

test("recovers on retry after an invalid API response", async ({ page }) => {
  await page.route("**/api/v1/health", (route) =>
    route.fulfill({ json: { status: "unexpected" } }),
  );
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("API unavailable");
  await page.unroute("**/api/v1/health");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("status")).toHaveText("API online");
});
