import { expect, test } from "@playwright/test";

test("verification page renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Anchorline Capital" })).toBeVisible();
  await expect(page.getByTestId("backend-status")).toBeVisible();
});

test("form validation works", async ({ page }) => {
  await page.goto("/");
  await page.getByPlaceholder("e.g. AAPL").fill("bad ticker");
  await page.getByRole("button", { name: "Validate" }).click();
  await expect(page.getByText("1-6 capital letters")).toBeVisible();
});
