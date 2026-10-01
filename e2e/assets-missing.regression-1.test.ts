// Regression: ISSUE-010 — a missing image's dialog had no Close control
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { mockApi } from "./support/mock-api"

test("a missing image explains itself and can be closed", async ({ page }) => {
  await mockApi(page, { media: [] })
  await page.goto("/assets?open=00000000-0000-4000-8000-000000000000")

  const dialog = page.getByRole("dialog")
  await expect(dialog.getByText("Couldn’t load this image")).toBeVisible()
  await dialog.getByRole("button", { name: "Close" }).click()

  await expect(page).toHaveURL(/\/assets$/)
  await expect(page.getByRole("dialog")).toHaveCount(0)
})
