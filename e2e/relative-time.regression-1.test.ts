// Regression: ISSUE-006 — relative times ("1 second ago") never updated while the page stayed open
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { media, mockApi } from "./support/mock-api"

const UPLOADED = new Date("2026-10-01T09:00:00.000Z")

test("an image's upload time keeps counting while the page is open", async ({ page }) => {
  await page.clock.install({ time: new Date(UPLOADED.getTime() + 5_000) })
  await mockApi(page, { media: [media({ createdAt: UPLOADED.toISOString() })] })
  await page.goto("/assets")

  const tile = page.getByRole("button", { name: /photo\.png/ })
  await expect(tile).toContainText(/\d+ seconds ago/)

  await page.clock.fastForward(2 * 60_000)
  await expect(tile).toContainText("2 minutes ago")
})
