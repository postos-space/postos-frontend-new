import { expect, test, type Page } from "@playwright/test"

import { billing, collectConsoleErrors, mockApi, stubRazorpay } from "./support/mock-api"

const card = (page: Page, name: string) => page.getByRole("article", { name: `${name} plan` })
const summary = (page: Page) => page.getByRole("complementary", { name: "Order summary" })

// A period end far in the future, so "extends from" dates don't depend on today.
const AGENCY_UNTIL = "2030-11-01T09:00:00.000Z"

test.describe("plans page", () => {
  test("shows Free, Creator and Agency and switches to yearly prices", async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await mockApi(page)
    await page.goto("/upgrade")

    await expect(page.getByRole("heading", { name: "Upgrade", level: 1 })).toBeVisible()
    await expect(page.getByText("You’re on the Free plan.")).toBeVisible()
    await expect(card(page, "Free")).toContainText("₹0")
    await expect(card(page, "Free").getByRole("button", { name: "Your current plan" })).toBeDisabled()
    await expect(card(page, "Creator")).toContainText("₹1,499")
    await expect(card(page, "Agency")).toContainText("₹7,999")
    await expect(card(page, "Agency")).toContainText("Unlimited brands")

    await page.getByRole("radio", { name: "Yearly" }).click()
    await expect(page).toHaveURL(/\/upgrade\?billing=yearly$/)
    await expect(card(page, "Creator")).toContainText("₹1,249")
    await expect(card(page, "Creator")).toContainText("₹14,990 billed yearly")
    expect(errors).toEqual([])
  })

  test("the comparison says what Free leaves out", async ({ page }) => {
    await mockApi(page)
    await page.goto("/upgrade")

    const table = page.getByRole("table")
    await expect(table.getByRole("columnheader", { name: /Free/ })).toBeVisible()
    const research = table.getByRole("row", { name: /Web research/ })
    await expect(research.getByText("Not included")).toHaveCount(1)
    await expect(research.getByText("Included", { exact: true })).toHaveCount(2)
    await expect(table.getByRole("row", { name: /^Brands About Brands/ })).toContainText("Unlimited")
  })

  test("the top bar's Upgrade button opens the page", async ({ page }) => {
    await mockApi(page)
    await page.goto("/settings")
    await page.getByRole("button", { name: "Upgrade" }).click()
    await expect(page).toHaveURL(/\/upgrade$/)
  })

  test("phones reach the page from the navigation menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockApi(page)
    await page.goto("/home")
    await page.getByRole("button", { name: "Open navigation" }).click()
    await page.getByRole("link", { name: "Plans" }).click()
    await expect(page).toHaveURL(/\/upgrade$/)
    await expect(card(page, "Creator")).toBeVisible()
    // The comparison table scrolls inside its card; the page itself doesn't scroll sideways.
    const sideways = await page.locator("main").evaluate((main) => main.scrollWidth - main.clientWidth)
    expect(sideways).toBe(0)
  })

  test("an Agency workspace isn't offered Creator", async ({ page }) => {
    await mockApi(page, { billing: billing({ plan: "AGENCY", interval: "MONTHLY", renewsAt: AGENCY_UNTIL }) })
    await page.goto("/upgrade")
    await expect(page.getByText(/paid through 1 Nov 2030/)).toBeVisible()
    await expect(card(page, "Creator").getByRole("button", { name: "Included in Agency" })).toBeDisabled()
    await expect(card(page, "Free").getByRole("button", { name: "Included in Agency" })).toBeDisabled()
    await expect(card(page, "Agency").getByRole("link", { name: "Extend plan" })).toBeVisible()
  })
})

test.describe("subscribe page", () => {
  test("a plan card leads to its own subscribe page, keeping the billing period", async ({ page }) => {
    await mockApi(page)
    await page.goto("/upgrade?billing=yearly")
    await card(page, "Creator").getByRole("link", { name: "Upgrade to Creator" }).click()

    await expect(page).toHaveURL(/\/upgrade\/creator\?billing=yearly$/)
    await expect(page.getByRole("heading", { name: "Subscribe to Creator" })).toBeVisible()
    await expect(summary(page)).toContainText("Yearly")
    await expect(summary(page).getByRole("button", { name: "Pay ₹14,990" })).toBeEnabled()
  })

  test("changing the billing period updates the total and the URL", async ({ page }) => {
    await mockApi(page)
    await page.goto("/upgrade/agency")
    await expect(summary(page).getByRole("button", { name: "Pay ₹7,999" })).toBeVisible()

    await page.getByRole("radio", { name: /Yearly/ }).click()
    await expect(page).toHaveURL(/\/upgrade\/agency\?billing=yearly$/)
    await expect(summary(page).getByRole("button", { name: "Pay ₹79,990" })).toBeVisible()
    await expect(page.getByRole("radio", { name: /Yearly/ })).toContainText("save ₹15,998")
  })

  test("paying opens Razorpay with the server's order and confirms it", async ({ page }) => {
    const { requests } = await mockApi(page)
    await stubRazorpay(page, "success")
    await page.goto("/upgrade/creator?billing=yearly")

    await summary(page).getByRole("button", { name: "Pay ₹14,990" }).click()
    await expect(page.getByRole("heading", { name: "You’re on Creator" })).toBeVisible()
    await expect(page.getByText("pay_mock1")).toBeVisible()

    const options = await page.evaluate(() => (window as unknown as { __rzpOptions: Record<string, unknown> }).__rzpOptions)
    expect(options).toMatchObject({ key: "rzp_test_mock", order_id: "order_mock1", amount: 1499000, currency: "INR" })
    expect(requests.find((r) => r.path.endsWith("/billing/checkout"))?.body).toEqual({ plan: "CREATOR", interval: "YEARLY" })
    expect(requests.find((r) => r.path.endsWith("/billing/confirm"))?.body).toEqual({
      razorpayOrderId: "order_mock1",
      razorpayPaymentId: "pay_mock1",
      razorpaySignature: "sig_mock",
    })

    await page.getByRole("link", { name: "Back to plans" }).click()
    await expect(card(page, "Creator")).toContainText("Current plan")
  })

  test("closing checkout charges nothing and confirms nothing", async ({ page }) => {
    const { requests } = await mockApi(page)
    await stubRazorpay(page, "dismiss")
    await page.goto("/upgrade/agency")

    await summary(page).getByRole("button", { name: /^Pay/ }).click()
    await expect(page.getByText("Checkout closed")).toBeVisible()
    expect(requests.some((r) => r.path.endsWith("/billing/confirm"))).toBe(false)
    await expect(summary(page).getByRole("button", { name: /^Pay/ })).toBeEnabled()
  })

  test("a failed attempt is reported", async ({ page }) => {
    await mockApi(page)
    await stubRazorpay(page, "fail")
    await page.goto("/upgrade/creator")
    await summary(page).getByRole("button", { name: /^Pay/ }).click()
    await expect(page.getByText("Payment didn’t go through")).toBeVisible()
  })

  test("says why paying is off without Razorpay keys", async ({ page }) => {
    await mockApi(page, { billing: billing({ checkoutEnabled: false, testMode: false }) })
    await page.goto("/upgrade/creator")
    await expect(summary(page)).toContainText("Payments aren’t set up yet")
    await expect(summary(page).getByRole("button", { name: /^Pay/ })).toBeDisabled()
    await expect(page.getByText("Test mode")).toHaveCount(0)
  })

  test("members can't pay", async ({ page }) => {
    const { state } = await mockApi(page)
    state.session.workspaces[0].role = "MEMBER"
    await page.goto("/upgrade/creator")
    await expect(summary(page)).toContainText("Only workspace owners and admins")
    await expect(summary(page).getByRole("button", { name: /^Pay/ })).toBeDisabled()
  })

  test("Agency can extend but not buy Creator", async ({ page }) => {
    await mockApi(page, { billing: billing({ plan: "AGENCY", interval: "MONTHLY", renewsAt: AGENCY_UNTIL }) })

    await page.goto("/upgrade/agency")
    await expect(page.getByRole("heading", { name: "Extend Agency" })).toBeVisible()
    await expect(summary(page)).toContainText("Adds to your plan from1 Nov 2030")
    await expect(summary(page)).toContainText("Paid through1 Dec 2030")

    await page.goto("/upgrade/creator")
    await expect(summary(page)).toContainText("already includes everything in Creator")
    await expect(summary(page).getByRole("button", { name: /^Pay/ })).toBeDisabled()
  })

  test("an unknown plan shows a way back", async ({ page }) => {
    await mockApi(page)
    await page.goto("/upgrade/enterprise")
    await expect(page.getByText("There’s no such plan")).toBeVisible()
    await page.getByRole("link", { name: "All plans" }).click()
    await expect(page).toHaveURL(/\/upgrade$/)
  })
})
