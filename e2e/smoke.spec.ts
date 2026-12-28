import { expect, test } from "@playwright/test";

test("landing page renders eduAI branding and navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("eduAI").first()).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: /turn any topic into a structured learning roadmap/i,
    })
  ).toBeVisible();
});

test("unauthenticated access to /app redirects to /login", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);
  await expect(
    page.getByRole("heading", { name: /welcome back/i })
  ).toBeVisible();
});

test("signup page renders required form fields", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByLabel(/full name/i)).toBeVisible();
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
});
