import { expect, test } from "@playwright/test";

test("la página abre con el título Torre Diaria", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Torre Diaria");
});

test("el navegador de las pruebas va en español (R17, I1): `locale` fijado en playwright.config.ts", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => navigator.language)).toMatch(/^es/);
});
