// Regression: /review findings on src/app/(app)/brandkit/page.tsx (fixed in 0457184)
//  - clearing the website or one-liner sent `undefined`, which the API ignores, so the old value came back
//  - a half-failed save rebuilt the form and wiped the brand details the user had typed
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { API_URL, mockApi } from "./support/mock-api"

test("clearing the website saves an empty value that survives a reload", async ({ page }) => {
  const { requests } = await mockApi(page)
  await page.goto("/brandkit")

  await page.getByLabel("Website").fill("")
  await page.getByRole("button", { name: "Save changes" }).click()
  await expect(page.getByText("All changes saved")).toBeVisible()

  const patch = requests.find((request) => request.method === "PATCH")
  expect(patch?.body).toMatchObject({ website: "" })
  await page.reload()
  await expect(page.getByLabel("Website")).toHaveValue("")
})

test("a failed brand update keeps the typed details while the voice still saves", async ({ page }) => {
  await mockApi(page)
  await page.route(`${API_URL}/workspaces/*/clients/*`, (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ code: "UNAVAILABLE", message: "Try later" }) })
      : route.fallback(),
  )
  await page.goto("/brandkit")

  await page.getByLabel("Brand name").fill("Renamed Brand")
  await page.getByLabel("Industry").fill("Coffee")
  await page.getByRole("button", { name: "Save changes" }).click()

  await expect(page.getByText("Couldn’t save the brand")).toBeVisible()
  await expect(page.getByLabel("Brand name")).toHaveValue("Renamed Brand")
  await expect(page.getByText("Unsaved changes")).toBeVisible()
})
