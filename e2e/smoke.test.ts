import { expect, test } from "@playwright/test"

import { collectConsoleErrors, mockApi } from "./support/mock-api"

test("a signed-out visit lands on the login form", async ({ page }) => {
  await mockApi(page, { signedIn: false })
  await page.goto("/home")
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole("button", { name: "Log In" })).toBeVisible()
})

test("a signed-in brand with no data shows the dashboard empty states", async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await mockApi(page)
  await page.goto("/home")
  await expect(page.getByRole("heading", { name: "Explore" })).toBeVisible()
  await expect(page.getByText("Nothing queued yet")).toBeVisible()
  await expect(page.getByText("No channels connected")).toBeVisible()
  expect(errors).toEqual([])
})
