// Regression: ISSUE-001 — /create sent briefs with no connected channel; the agent replied with a dead end
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { account, mockApi } from "./support/mock-api"

const BRIEF = "Announce our new roast for LinkedIn"

test("with no connected channel, /create explains why and does not send", async ({ page }) => {
  const { requests } = await mockApi(page, { accounts: [] })
  await page.goto("/create")

  await expect(page.getByText("Connect a channel first.")).toBeVisible()
  await page.getByRole("textbox", { name: "Prompt" }).fill(BRIEF)
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled()

  await page.getByRole("textbox", { name: "Prompt" }).press("Enter")
  await expect(page.getByRole("button", { name: "Launch announcement" })).toBeDisabled()
  expect(requests.filter((request) => request.path.endsWith("/conversations") && request.method === "POST")).toEqual([])
})

test("with a connected channel, Send is available", async ({ page }) => {
  await mockApi(page, { accounts: [account()] })
  await page.goto("/create")

  await expect(page.getByText("Connect a channel first.")).toHaveCount(0)
  await page.getByRole("textbox", { name: "Prompt" }).fill(BRIEF)
  await expect(page.getByRole("button", { name: "Send" })).toBeEnabled()
  await expect(page.getByRole("button", { name: "Launch announcement" })).toBeEnabled()
})
