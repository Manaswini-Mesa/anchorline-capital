import { expect, test } from "@playwright/test";

const views = [
  { path: "/", text: "Trading Desk" },
  { path: "/head", text: "Every trade and its reason" },
  { path: "/family", text: "Representative family view" },
  { path: "/owner", text: "Portfolio today" },
];

for (const v of views) {
  test(`dashboard ${v.path} renders`, async ({ page }) => {
    await page.goto(v.path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("PAPER TRADING ONLY")).toBeVisible();
    await expect(page.getByText(v.text).first()).toBeVisible();
  });
}

test("trading desk line-item tabs switch", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Trades & orders/ }).click();
  await expect(page.getByText("Why bought · news")).toBeVisible();
  await page.getByRole("button", { name: /Signal log/ }).click();
  await expect(page.getByText("Decision", { exact: true })).toBeVisible();
});

test("navigation between the views works", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Investment Head" }).click();
  await expect(page).toHaveURL(/\/head$/);
  await page.getByRole("link", { name: "Family view" }).click();
  await expect(page).toHaveURL(/\/family$/);
  await page.getByRole("link", { name: "Owner summary" }).click();
  await expect(page).toHaveURL(/\/owner$/);
});
