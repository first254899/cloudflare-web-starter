import { expect, test } from "@playwright/test";
import { signup } from "./signup";

test("requires a session and supports owner-scoped CRUD from the browser", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login$/);
  await signup(page, "Alice");
  await page.goto("/dashboard");
  await expect(page.getByText("No items found.")).toBeVisible();
  await page.getByLabel("Item title").fill("First owned item");
  await page.getByRole("button", { name: "Add item" }).click();
  await expect(page.getByText("First owned item")).toBeVisible();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Item title").fill("Updated item");
  await page.getByRole("button", { name: "Save item" }).click();
  await expect(page.getByText("Updated item")).toBeVisible();

  await page.getByLabel("Search").fill("missing");
  await expect(page.getByText("No items found.")).toBeVisible();
  await page.getByLabel("Search").clear();
  await page.getByRole("button", { name: "Mark done" }).click();
  await page.getByLabel("Status").selectOption("done");
  await expect(page.getByText("Updated item")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("No items found.")).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/login$/);
});
