import { test, expect, type Page } from "@playwright/test";

import { CURATOR, MEMBER } from "./fixtures/accounts";

async function signInAs(page: Page, account: { email: string; password: string }) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("a member who signs in with the right password is taken to the library [R1.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await expect(page).toHaveURL("/");
  await expect(page.getByText("PromptShelf").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
});

test("a wrong password shows an error and stays on the sign-in page [R1.2]", async ({ page }) => {
  const wrongPassword = `wrong-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await signInAs(page, { email: MEMBER.email, password: wrongPassword });
  await expect(page.getByRole("alert")).toHaveText("Wrong email or password.");
  await expect(page).toHaveURL("/sign-in");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("a curator creates an account that can then sign in [R1.3]", async ({ page }) => {
  const newEmail = `new.member.${Date.now()}@promptshelf.example`;
  const tempPassword = `Temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await signInAs(page, CURATOR);
  await expect(page).toHaveURL("/");

  await page.goto("/accounts");
  await page.getByLabel("Name").fill("Alex Morgan");
  await page.getByLabel("Email").fill(newEmail);
  await page.getByLabel("Temporary password").fill(tempPassword);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText(newEmail);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");

  await signInAs(page, { email: newEmail, password: tempPassword });
  await expect(page).toHaveURL("/");
});

test("a person who is not signed in is sent to the sign-in page from any address [R1.4]", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL("/sign-in");

  await page.goto("/accounts");
  await expect(page).toHaveURL("/sign-in");
});
