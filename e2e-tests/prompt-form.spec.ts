import { test, expect, type Page } from "@playwright/test";

import { CURATOR, MEMBER, OTHER_MEMBER } from "./fixtures/accounts";

async function signInAs(page: Page, account: { email: string; password: string }) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
}

function uniqueTitle(label: string) {
  return `${label} ${Date.now()} ${Math.floor(Math.random() * 10000)}`;
}

/** Creates a prompt through the New prompt form and returns its id from the address. */
async function createPrompt(page: Page, title: string, body: string, options: { isPrivate?: boolean } = {}) {
  await page.goto("/");
  await page.getByRole("link", { name: "New prompt" }).click();
  await expect(page).toHaveURL("/prompts/new");
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Tags", { exact: true }).fill("testing, sales");
  if (options.isPrivate) await page.getByRole("switch").click();
  await page.getByLabel("Prompt text", { exact: true }).fill(body);
  await page.getByRole("button", { name: "Save prompt" }).click();
  await expect(page).toHaveURL(/\/prompts\/\d+$/);
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  return new URL(page.url()).pathname.split("/")[2];
}

/** Opens the edit form for a prompt and saves it with a new title and text. */
async function editPrompt(page: Page, id: string, title: string, body: string) {
  await page.goto(`/prompts/${id}/edit`);
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(/.+/);
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page.getByLabel("Prompt text", { exact: true }).fill(body);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(`/prompts/${id}`);
}

test("a member saves a new prompt and it opens and appears in the library [R4.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  const title = uniqueTitle("Onboarding checklist");

  await createPrompt(page, title, "Write a checklist for {role} starting on {start_date}.");

  await page.goto("/");
  await expect(page.getByTestId("prompt-card").filter({ hasText: title })).toBeVisible();
});

test("a blank title or text is refused and the empty fields are marked [R4.2]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await page.goto("/prompts/new");

  await page.getByLabel("Tags", { exact: true }).fill("testing");
  await page.getByRole("button", { name: "Save prompt" }).click();

  await expect(page.getByText("Enter a title.")).toBeVisible();
  await expect(page.getByText("Enter the prompt text.")).toBeVisible();
  await expect(page.getByLabel("Title", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL("/prompts/new");
});

test("a private prompt is seen only by its author [R4.3]", async ({ page }) => {
  await signInAs(page, MEMBER);
  const title = uniqueTitle("Private renewal notes");
  const id = await createPrompt(page, title, "Notes for {account_name} only.", { isPrivate: true });
  await signOut(page);

  await signInAs(page, OTHER_MEMBER);
  await page.goto(`/prompts/${id}`);
  await expect(page.getByText("This prompt is not in the library")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(title)).toHaveCount(0);
});

test("each distinct fill-in name becomes one box used in every place [R4.4]", async ({ page }) => {
  await signInAs(page, MEMBER);
  const title = uniqueTitle("Greeting");
  await createPrompt(page, title, "Hello {customer_name}, thanks {customer_name}. Meet on {date}.");

  await expect(page.getByLabel("customer_name", { exact: true })).toHaveCount(1);
  await expect(page.getByLabel("date", { exact: true })).toHaveCount(1);

  await page.getByLabel("customer_name", { exact: true }).fill("Dana");
  await expect(page.getByTestId("finished-prompt")).toContainText("Hello Dana, thanks Dana.");
});

test("saving an edit keeps the previous text as a version [R5.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  const original = "Original wording for {topic}.";
  const id = await createPrompt(page, uniqueTitle("Edited prompt"), original);

  await editPrompt(page, id, uniqueTitle("Edited prompt renamed"), "Revised wording for {topic}.");
  await expect(page.getByText("Revised wording for {topic}.")).toBeVisible();

  await page.goto(`/prompts/${id}/versions`);
  const versions = page.getByTestId("version");
  await expect(versions).toHaveCount(2);
  await expect(versions.nth(1)).toContainText(original);
});

test("a member who did not write the prompt sees no Edit or Delete [R5.2]", async ({ page }) => {
  await signInAs(page, OTHER_MEMBER);
  await page.goto("/");
  await page.getByTestId("prompt-card").filter({ hasText: "Customer follow-up email" }).getByRole("link").first().click();
  await expect(page.getByRole("heading", { name: "Customer follow-up email", exact: true })).toBeVisible();

  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Versions" })).toBeVisible();
});

test("a curator restores an earlier version as the current one [R5.3]", async ({ page }) => {
  await signInAs(page, MEMBER);
  const originalTitle = uniqueTitle("Restorable prompt");
  const id = await createPrompt(page, originalTitle, "First wording for {topic}.");
  await editPrompt(page, id, uniqueTitle("Restorable prompt changed"), "Second wording for {topic}.");
  await signOut(page);

  await signInAs(page, CURATOR);
  await page.goto(`/prompts/${id}/versions`);
  await expect(page.getByTestId("version")).toHaveCount(2);
  await page.getByTestId("version").nth(1).getByRole("button", { name: "Restore" }).click();

  await expect(page.getByTestId("version")).toHaveCount(3);
  await expect(page.getByTestId("version").first()).toContainText(originalTitle);
  await expect(page.getByTestId("version").first().getByText("Current")).toBeVisible();
  await page.goto(`/prompts/${id}`);
  await expect(page.getByRole("heading", { name: originalTitle, exact: true })).toBeVisible();
});

test("deleting a prompt removes it and its versions [R5.4]", async ({ page }) => {
  await signInAs(page, MEMBER);
  const title = uniqueTitle("Disposable prompt");
  const id = await createPrompt(page, title, "Short-lived text.");

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete prompt" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Prompt library" })).toBeVisible();
  await expect(page.getByText(title)).toHaveCount(0);
  await page.goto(`/prompts/${id}`);
  await expect(page.getByText("This prompt is not in the library")).toBeVisible();
});

test("the Versions list shows each editor and time, newest first [R5.5]", async ({ page }) => {
  await signInAs(page, MEMBER);
  const original = "Earlier text for {topic}.";
  const id = await createPrompt(page, uniqueTitle("Versioned prompt"), original);
  const latestTitle = uniqueTitle("Versioned prompt latest");
  await editPrompt(page, id, latestTitle, "Latest text for {topic}.");

  await page.goto(`/prompts/${id}/versions`);
  const versions = page.getByTestId("version");
  await expect(versions).toHaveCount(2);
  await expect(versions.first()).toContainText(latestTitle);
  await expect(versions.first()).toContainText("Saved by Jordan Reyes");
  await expect(versions.first().getByText("Current")).toBeVisible();
  await expect(versions.nth(1)).toContainText(original);
});
