import { expect, test } from "@playwright/test";

const healthUrl = "https://127.0.0.1:8787/api/v1/health";

test("loads the Worker health over CORS from the built Pages site", async ({
  page,
}) => {
  const health = page.waitForResponse(healthUrl);
  const document = await page.goto("/");
  expect(document?.headers()["content-security-policy"]).toContain(
    "connect-src 'self' https://127.0.0.1:8787",
  );
  const response = await health;
  expect(response.ok()).toBe(true);
  expect(response.headers()["access-control-allow-origin"]).toBe(
    "http://127.0.0.1:4173",
  );
  await expect(
    page.getByRole("heading", { name: "Cloudflare Web Starter" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("API online");
});

test("recovers on retry after an invalid API response", async ({ page }) => {
  await page.route(healthUrl, (route) =>
    route.fulfill({
      headers: { "Access-Control-Allow-Origin": "http://127.0.0.1:4173" },
      json: { status: "unexpected" },
    }),
  );
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("API unavailable");
  await page.unroute(healthUrl);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("status")).toHaveText("API online");
});

test("Pages CSP blocks connections outside the configured origin", async ({
  page,
}) => {
  await page.goto("/");
  const directive = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener(
          "securitypolicyviolation",
          (event) => resolve(event.effectiveDirective),
          { once: true },
        );
        void fetch("https://127.0.0.1:8788/").catch(() => undefined);
      }),
  );
  expect(directive).toBe("connect-src");
});
