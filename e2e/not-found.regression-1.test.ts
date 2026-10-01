// Regression: ISSUE-004 — unknown routes showed the bare framework 404 with no way back
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { mockApi } from "./support/mock-api"

test("an unknown route returns 404 with a way back into the app", async ({ page }) => {
  await mockApi(page)
  const response = await page.goto("/this-route-does-not-exist")
  expect(response?.status()).toBe(404)

  const back = page.getByRole("link", { name: "Back to PostOS" })
  await expect(back).toHaveAttribute("href", "/home")
  await back.click()
  await expect(page).toHaveURL(/\/home$/)
})
