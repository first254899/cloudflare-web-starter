import { expect, test } from "@playwright/test";
import { signup } from "./signup";

test("ingests a private document and answers with local mock citations", async ({
  page,
}) => {
  await signup(page, "Reader");
  await page.goto("/ask");
  await page.getByLabel("Document title").fill("Operations handbook");
  await page
    .getByLabel("Document text")
    .fill(
      "Cloudflare stores documents in R2. The preview Worker uses an isolated bucket.",
    );
  await page.getByRole("button", { name: "Ingest document" }).click();
  await expect(page.getByRole("status")).toHaveText("Document ready.");
  await page
    .getByLabel("Question")
    .fill("Where does Cloudflare store documents?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sources" })).toBeVisible();
  await expect(
    page.getByText("[1] Operations handbook", { exact: true }),
  ).toBeVisible();
});
