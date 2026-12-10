import { expect, test } from "@playwright/test";
import { signup } from "./signup";

test("protects account routes and ends the browser session on logout", async ({
  page,
}) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/login$/);
  await signup(page, "Member");
  await expect(page.getByText("Member", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/login$/);
});
