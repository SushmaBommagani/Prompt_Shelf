import { test, expect, type Page } from "@playwright/test";

import { MEMBER, OTHER_MEMBER } from "./fixtures/accounts";

const SEEDED_TITLES = [
  "Customer follow-up email",
  "Meeting notes summary",
  "Bug report triage",
  "Weekly status update",
  "Job description draft",
  "Renewal negotiation plan",
  "Support reply in plain English",
  "Blog post outline",
];

async function signInAs(page: Page, account: { email: string; password: string }) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
}

function cardFor(page: Page, title: string) {
  return page.getByTestId("prompt-card").filter({ hasText: title });
}

async function openPrompt(page: Page, title: string) {
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

test("a member saves a prompt and it appears in the Saved list [R8.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Blog post outline");

  const saveButton = page.getByRole("button", { name: "Save", exact: true });
  await saveButton.click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("link", { name: "Saved", exact: true }).click();
  await expect(page).toHaveURL("/saved");
  await expect(cardFor(page, "Blog post outline")).toBeVisible();
});

test("clicking Saved again removes the prompt from the Saved list [R8.2]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Job description draft");

  const saveButton = page.getByRole("button", { name: "Save", exact: true });
  if (await saveButton.isVisible()) {
    await saveButton.click();
  }
  const savedButton = page.getByRole("button", { name: "Saved", exact: true });
  await expect(savedButton).toHaveAttribute("aria-pressed", "true");
  await savedButton.click();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("link", { name: "Saved", exact: true }).click();
  await expect(page).toHaveURL("/saved");
  await expect(cardFor(page, "Job description draft")).toHaveCount(0);
});

test("the Saved view lists only the prompts the member saved [R8.3]", async ({ page }) => {
  await signInAs(page, OTHER_MEMBER);
  await page.getByRole("link", { name: "Saved", exact: true }).click();
  await expect(page).toHaveURL("/saved");
  await expect(page.getByText("No saved prompts yet")).toBeVisible();

  await page.getByRole("link", { name: "Library", exact: true }).click();
  await openPrompt(page, "Support reply in plain English");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Saved", exact: true }).click();
  await expect(cardFor(page, "Support reply in plain English")).toBeVisible();
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
});

test("the app opens with the eight sample prompts in the library [R9.1]", async ({ page }) => {
  await signInAs(page, MEMBER);

  for (const title of SEEDED_TITLES) {
    await expect(cardFor(page, title)).toBeVisible();
  }
});

test("the recommended prompt shows its badge and the private prompt shows only to its author [R9.2]", async ({
  page,
}) => {
  await signInAs(page, MEMBER);
  await expect(cardFor(page, "Weekly status update").getByText("Recommended", { exact: true })).toBeVisible();
  await expect(cardFor(page, "Renewal negotiation plan").getByText("Private", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");

  await signInAs(page, OTHER_MEMBER);
  await page.getByLabel("Search by title").fill("Renewal");
  await expect(page.getByText("No prompts match your search")).toBeVisible();
});
