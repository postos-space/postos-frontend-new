// Regression: ISSUE-005 — the assets counter read "1 images"
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { media, mockApi } from "./support/mock-api"

const library = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    media({ id: `33333333-3333-4333-8333-${String(index).padStart(12, "0")}`, originalFilename: `photo-${index}.png` }),
  )

for (const [count, label] of [
  [1, "1 image"],
  [2, "2 images"],
] as const) {
  test(`the assets counter reads "${label}"`, async ({ page }) => {
    await mockApi(page, { media: library(count) })
    await page.goto("/assets")
    await expect(page.getByText(label, { exact: true })).toBeVisible()
  })
}
