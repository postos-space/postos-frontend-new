// Regression: /review finding on src/components/shell/sidebar.tsx (fixed in 0457184) — "1 accounts"
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { account, mockApi } from "./support/mock-api"

test("the sidebar counts one connected account in the singular", async ({ page }) => {
  await mockApi(page, { accounts: [account()] })
  await page.goto("/home")
  await expect(page.getByRole("complementary").getByText("1 account", { exact: true })).toBeVisible()
})
