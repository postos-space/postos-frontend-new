// Regression: ISSUE-002 — deleting an open image refetched it (404) and logged a console error
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { collectConsoleErrors, media, mockApi } from "./support/mock-api"

test("deleting the open image closes it without requesting it again", async ({ page }) => {
  const image = media()
  const errors = collectConsoleErrors(page)
  const { requests } = await mockApi(page, { media: [image] })
  await page.goto(`/assets?open=${image.id}`)

  const dialog = page.getByRole("dialog")
  await dialog.getByRole("button", { name: "Delete" }).click()
  await dialog.getByRole("button", { name: "Delete" }).click()

  await expect(page).toHaveURL(/\/assets$/)
  await expect(page.getByText("No images yet")).toBeVisible()
  const deletedAt = requests.findIndex((request) => request.method === "DELETE")
  expect(deletedAt).toBeGreaterThan(-1)
  const after = requests.slice(deletedAt + 1).filter((request) => request.path.endsWith(`/media/${image.id}`))
  expect(after).toEqual([])
  expect(errors).toEqual([])
})
