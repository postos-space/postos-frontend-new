import { expect, test } from "@playwright/test"

import { collectConsoleErrors, mockApi } from "./support/mock-api"

// /privacy is the Privacy Policy URL the platform app reviews check, so it must open without signing in.
test("a signed-out visitor can read the privacy policy", async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await mockApi(page, { signedIn: false })
  await page.goto("/privacy")

  await expect(page).toHaveURL(/\/privacy$/)
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible()
  await expect(page.getByRole("heading", { name: /How to delete your data/ })).toBeVisible()
  await expect(page.getByText(/Limited Use requirements/)).toBeVisible()
  expect(errors).toEqual([])
})

test("the contents list jumps to its section", async ({ page }) => {
  await mockApi(page, { signedIn: false })
  await page.goto("/privacy")
  await page.getByRole("navigation", { name: "Contents" }).getByRole("link", { name: /Cookies and local storage/ }).click()
  await expect(page).toHaveURL(/#cookies$/)
  await expect(page.getByRole("heading", { name: /Cookies and local storage/ })).toBeInViewport()
})

test("signup links to the privacy policy and login does not", async ({ page }) => {
  await mockApi(page, { signedIn: false })
  await page.goto("/signup")
  await page.getByRole("link", { name: "Privacy Policy" }).click()
  await expect(page).toHaveURL(/\/privacy$/)

  await page.goto("/login")
  await expect(page.getByRole("button", { name: "Log In" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Privacy Policy" })).toHaveCount(0)
})
