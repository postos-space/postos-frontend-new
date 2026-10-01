// Regression: ISSUE-003 — a missing post offered "Try again", which can only 404 again
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { API_URL, mockApi } from "./support/mock-api"

const MISSING = "00000000-0000-4000-8000-000000000000"

test("a missing post says so without offering a retry", async ({ page }) => {
  await mockApi(page)
  await page.goto(`/schedule?post=${MISSING}`)

  const dialog = page.getByRole("dialog")
  await expect(dialog.getByText("Post not found")).toBeVisible()
  await expect(dialog.getByRole("button", { name: "Try again" })).toHaveCount(0)
})

test("a server error still offers a retry", async ({ page }) => {
  await mockApi(page)
  await page.route(`${API_URL}/**/posts/${MISSING}*`, (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ code: "UNAVAILABLE", message: "Try later" }) }),
  )
  await page.goto(`/schedule?post=${MISSING}`)

  await expect(page.getByRole("dialog").getByRole("button", { name: "Try again" })).toBeVisible()
})
