import { test, expect, type Page } from "@playwright/test";

import { CURATOR, MEMBER, OTHER_MEMBER } from "./fixtures/accounts";

async function signInAs(page: Page, account: { email: string; password: string }) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
}

async function openPrompt(page: Page, title: string) {
  await page.goto("/");
  await page
    .getByTestId("prompt-card")
    .filter({ hasText: title })
    .getByRole("link", { name: title, exact: true })
    .click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
}

test("the finished text updates as a fill-in box is typed in [R3.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Customer follow-up email");

  await expect(page.getByTestId("finished-prompt")).toContainText("Write a warm follow-up email to {customer_name}");
  await page.getByLabel("customer_name", { exact: true }).fill("Dana Whitfield");

  await expect(page.getByTestId("finished-prompt")).toContainText("Write a warm follow-up email to Dana Whitfield");
});

test("the Copy button stays off until every fill-in field is filled [R3.2]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Customer follow-up email");
  const copy = page.getByRole("button", { name: "Copy", exact: true });

  await expect(copy).toBeDisabled();
  await page.getByLabel("customer_name", { exact: true }).fill("Dana");
  await page.getByLabel("product_name", { exact: true }).fill("Team plan");
  await page.getByLabel("next_step", { exact: true }).fill("a demo");
  await expect(copy).toBeDisabled();

  await page.getByLabel("date", { exact: true }).fill("Friday");
  await expect(copy).toBeEnabled();
});

test("Copy puts the finished text on the clipboard and confirms it [R3.3]", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signInAs(page, MEMBER);
  await openPrompt(page, "Customer follow-up email");

  await page.getByLabel("customer_name", { exact: true }).fill("Dana");
  await page.getByLabel("product_name", { exact: true }).fill("Team plan");
  await page.getByLabel("next_step", { exact: true }).fill("a demo");
  await page.getByLabel("date", { exact: true }).fill("Friday");
  await page.getByRole("button", { name: "Copy", exact: true }).click();

  await expect(page.getByText("Copied to clipboard")).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain("Write a warm follow-up email to Dana about Team plan");
});

test("a prompt with no fill-in fields has Copy enabled at once [R3.4]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Blog post outline");

  await expect(page.getByText("This prompt has no blanks to fill in.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeEnabled();
});

test("a star rating is saved and the average updates [R6.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Blog post outline");
  await expect(page.getByText("4.0 average from 1 rating")).toBeVisible();

  await page.getByRole("button", { name: "Rate 5 stars" }).click();

  await expect(page.getByText("Your rating: 5 of 5")).toBeVisible();
  await expect(page.getByText("4.5 average from 2 ratings")).toBeVisible();
});

test("rating again replaces the earlier rating [R6.2]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Job description draft");

  await page.getByRole("button", { name: "Rate 4 stars" }).click();
  await expect(page.getByText("Your rating: 4 of 5")).toBeVisible();

  await page.getByRole("button", { name: "Rate 2 stars" }).click();
  await expect(page.getByText("Your rating: 2 of 5")).toBeVisible();
  await expect(page.getByText("from 2 ratings")).toBeVisible();
});

test("a new comment appears at the top of the list with the author's name [R6.3]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Meeting notes summary");

  await page.getByLabel("Your comment").fill("Great for weekly reviews.");
  await page.getByRole("button", { name: "Post comment" }).click();

  const first = page.getByTestId("comment").first();
  await expect(first).toContainText("Great for weekly reviews.");
  await expect(first).toContainText("Jordan Reyes");
  await expect(page.getByLabel("Your comment")).toHaveValue("");
});

test("a blank comment cannot be posted [R6.4]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Job description draft");
  const post = page.getByRole("button", { name: "Post comment" });

  await expect(post).toBeDisabled();
  await page.getByLabel("Your comment").fill("    ");
  await expect(post).toBeDisabled();
  await expect(page.getByTestId("comment")).toHaveCount(0);
});

test("a comment is deleted by its own author [R6.5]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Meeting notes summary");

  await page.getByLabel("Your comment").fill("Temporary note to remove.");
  await page.getByRole("button", { name: "Post comment" }).click();
  const comment = page.getByTestId("comment").filter({ hasText: "Temporary note to remove." });
  await expect(comment).toBeVisible();

  await comment.getByRole("button", { name: "Delete comment" }).click();
  await expect(comment).toHaveCount(0);
});

test("a curator can delete any member's comment [R6.5]", async ({ page }) => {
  await signInAs(page, CURATOR);
  await openPrompt(page, "Weekly status update");
  const comment = page.getByTestId("comment").filter({ hasText: "The blockers section keeps the leadership call short." });
  await expect(comment).toBeVisible();

  await comment.getByRole("button", { name: "Delete comment" }).click();
  await expect(comment).toHaveCount(0);
});

test("Save adds the prompt to the saved list and shows it as saved [R8.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Meeting notes summary");

  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");
  const saved = await page.request.get("/api/saved");
  const titles = ((await saved.json()) as { title: string }[]).map((prompt) => prompt.title);
  expect(titles).toContain("Meeting notes summary");
});

test("clicking Saved again removes the prompt from the saved list [R8.2]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Bug report triage");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Saved", exact: true }).click();

  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "false");
  const saved = await page.request.get("/api/saved");
  const titles = ((await saved.json()) as { title: string }[]).map((prompt) => prompt.title);
  expect(titles).not.toContain("Bug report triage");
});

test("the saved list shows only prompts the member may see [R8.3]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await openPrompt(page, "Renewal negotiation plan");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();

  const ownList = await page.request.get("/api/saved");
  const ownTitles = ((await ownList.json()) as { title: string }[]).map((prompt) => prompt.title);
  expect(ownTitles).toContain("Renewal negotiation plan");

  await page.getByRole("button", { name: "Sign out" }).click();
  await signInAs(page, OTHER_MEMBER);
  const otherList = await page.request.get("/api/saved");
  const otherTitles = ((await otherList.json()) as { title: string }[]).map((prompt) => prompt.title);
  expect(otherTitles).not.toContain("Renewal negotiation plan");
});
