// Regression: ISSUE-008 — a signed-in user who opened /login was asked to log in again
// Found by /qa on 2026-10-01
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test, type Page } from "@playwright/test"

import { mockApi } from "./support/mock-api"

/** What the app keeps in localStorage after a signed-in visit (cleared on logout). */
async function rememberScope(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem(
      "postos.ui.v2",
      JSON.stringify({ state: { workspaceId: "11111111-1111-4111-8111-111111111111", clientId: null }, version: 2 }),
    )
  })
}

for (const path of ["/login", "/signup"]) {
  test(`a signed-in visit to ${path} goes to the app`, async ({ page }) => {
    await rememberScope(page)
    await mockApi(page, { signedIn: true })
    await page.goto(path)
    await expect(page).toHaveURL(/\/home$/)
  })
}

test("a signed-out visitor sees the form and the page doesn't probe the session", async ({ page }) => {
  const { requests } = await mockApi(page, { signedIn: false })
  await page.goto("/login")
  await expect(page.getByRole("button", { name: "Log In" })).toBeVisible()
  await page.waitForLoadState("networkidle")
  expect(requests.filter((request) => request.path.startsWith("/auth/"))).toEqual([])
})

test("an expired session with a remembered scope stays on the form and forgets the scope", async ({ page }) => {
  await rememberScope(page)
  await mockApi(page, { signedIn: false })
  const probe = page.waitForResponse((response) => response.url().endsWith("/auth/me"))
  await page.goto("/login")

  expect((await probe).status()).toBe(401)
  await expect(page.getByRole("button", { name: "Log In" })).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("postos.ui.v2") ?? "{}").state?.workspaceId ?? null))
    .toBeNull()
  await expect(page).toHaveURL(/\/login$/)
})
