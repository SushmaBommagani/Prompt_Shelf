import { test, expect, type Page } from "@playwright/test";

import { CURATOR, MEMBER, OTHER_MEMBER } from "./fixtures/accounts";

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

test("a search by title shows only the prompts whose title contains the text [R2.1]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await expect(cardFor(page, "Weekly status update")).toBeVisible();

  await page.getByLabel("Search by title").fill("status");

  await expect(cardFor(page, "Weekly status update")).toBeVisible();
  await expect(cardFor(page, "Customer follow-up email")).toHaveCount(0);
  await expect(page.getByTestId("prompt-card")).toHaveCount(1);
});

test("a tag filter shows only the prompts with that tag [R2.2]", async ({ page }) => {
  await signInAs(page, MEMBER);

  await page.getByRole("combobox", { name: "Filter by tag" }).click();
  await page.getByRole("option", { name: "support", exact: true }).click();

  await expect(cardFor(page, "Support reply in plain English")).toBeVisible();
  await expect(cardFor(page, "Bug report triage")).toBeVisible();
  await expect(cardFor(page, "Weekly status update")).toHaveCount(0);
  await expect(page.getByTestId("prompt-card")).toHaveCount(2);
});

test("a search that matches nothing shows the no-match empty state [R2.3]", async ({ page }) => {
  await signInAs(page, MEMBER);

  await page.getByLabel("Search by title").fill("zzz-nothing-matches");

  await expect(page.getByText("No prompts match your search")).toBeVisible();
  await expect(page.getByTestId("prompt-card")).toHaveCount(0);
});

test("a private prompt is hidden from everyone except its author [R2.4]", async ({ page }) => {
  await signInAs(page, OTHER_MEMBER);
  await page.getByLabel("Search by title").fill("Renewal");
  await expect(page.getByText("No prompts match your search")).toBeVisible();
  await expect(cardFor(page, "Renewal negotiation plan")).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");

  await signInAs(page, MEMBER);
  await page.getByLabel("Search by title").fill("Renewal");
  await expect(cardFor(page, "Renewal negotiation plan")).toBeVisible();
  await expect(cardFor(page, "Renewal negotiation plan").getByText("Private", { exact: true })).toBeVisible();
});

test("a curator turns on Recommended and the badge shows, and it stays after reload [R7.1]", async ({ page }) => {
  await signInAs(page, CURATOR);
  const card = cardFor(page, "Customer follow-up email");
  await expect(card.getByText("Recommended", { exact: true })).toHaveCount(0);

  await card.getByRole("switch").click();
  await expect(card.getByText("Recommended", { exact: true })).toBeVisible();

  await page.reload();
  await expect(cardFor(page, "Customer follow-up email").getByText("Recommended", { exact: true })).toBeVisible();
});

test("a member does not see the Recommended toggle [R7.2]", async ({ page }) => {
  await signInAs(page, MEMBER);
  await expect(cardFor(page, "Weekly status update")).toBeVisible();

  await expect(page.getByRole("switch")).toHaveCount(0);
  await expect(cardFor(page, "Weekly status update").getByText("Recommended", { exact: true })).toBeVisible();
});

test("a curator turns off Recommended and the badge is removed [R7.3]", async ({ page }) => {
  await signInAs(page, CURATOR);
  const card = cardFor(page, "Weekly status update");
  await expect(card.getByText("Recommended", { exact: true })).toBeVisible();

  await card.getByRole("switch").click();
  await expect(card.getByText("Recommended", { exact: true })).toHaveCount(0);
});
