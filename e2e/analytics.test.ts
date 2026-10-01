import { expect, test } from "@playwright/test"

import type {
  AnalyticsAccount,
  AnalyticsOverview,
  AnalyticsPostDetail,
  AnalyticsPostsPage,
  DerivedMetric,
  MetricCard,
} from "../src/api/types"
import { collectConsoleErrors, mockApi } from "./support/mock-api"

const X_ID = "77777777-7777-4777-8777-777777777777"
const LINKEDIN_ID = "88888888-8888-4888-8888-888888888888"
const INSTAGRAM_ID = "99999999-9999-4999-8999-999999999999"
const VARIANT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"

function analyticsAccount(overrides: Partial<AnalyticsAccount> = {}): AnalyticsAccount {
  return {
    id: X_ID,
    platform: "X",
    accountType: "PERSON",
    accountName: "Acme on X",
    avatarUrl: null,
    status: "ACTIVE",
    followerCount: 12_480,
    lastSyncedAt: "2026-10-01T08:00:00.000Z",
    needsReconnect: false,
    missingScopes: [],
    unavailable: null,
    ...overrides,
  }
}

const days = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 8, 2 + i))
  return d.toISOString().slice(0, 10)
})

function derived(series: (number | null)[], overrides: Partial<DerivedMetric> = {}): DerivedMetric {
  return {
    value: series.reduce<number>((a, b) => a + (b ?? 0), 0),
    delta: 12.5,
    series,
    kind: "count",
    averaged: false,
    estimated: true,
    ...overrides,
  }
}

const wave = (scale: number) => days.map((_, i) => (i > 27 ? null : Math.round(scale * (1 + Math.sin(i / 3)) + scale)))
const card = (metric: string, label: string, scale: number): MetricCard => ({ metric, label, derived: derived(wave(scale)) })

const xAccount = analyticsAccount()
const readyOverview: AnalyticsOverview = {
  account: xAccount,
  range: 30,
  state: "READY",
  followers: { total: 12_480, growthMetric: "followers", growth: derived(wave(3), { value: 214, delta: -8 }) },
  cards: [card("views", "Views", 900)],
  engagement: {
    rate: derived(wave(0.02), { value: 4.37, delta: 6.2, kind: "percent", estimated: true }),
    formula: "(Likes + Replies + Reposts + Bookmarks) ÷ Views",
    parts: [card("likes", "Likes", 30), card("replies", "Replies", 4), card("reposts", "Reposts", 6), card("bookmarks", "Bookmarks", 2)],
  },
  chart: {
    labels: days,
    defaultMetric: "views",
    metrics: [card("views", "Views", 900), card("likes", "Likes", 30), card("replies", "Replies", 4)],
  },
  calculatedNote:
    "Underlying data comes from X. The engagement rate, estimates built from per-post counts, follower growth and % changes vs. the previous period are calculated by PostOS, not reported by X.",
  capturedAt: "2026-10-01T08:00:00.000Z",
}

const postsPage: AnalyticsPostsPage = {
  columns: [
    { key: "views", label: "Views", kind: "count" },
    { key: "likes", label: "Likes", kind: "count" },
    { key: "engagement", label: "Engagement rate", kind: "percent" },
  ],
  rows: [
    {
      variantId: VARIANT_ID,
      postId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      caption: "We just shipped scheduled analytics",
      publishedAt: "2026-09-28T10:00:00.000Z",
      externalPostUrl: "https://x.com/acme/status/1",
      mediaId: null,
      stats: { views: 18_200, likes: 640, engagement: 4.81 },
    },
  ],
  total: 1,
  page: 1,
  pageSize: 10,
  totalPages: 1,
  sort: "views",
  dir: "desc",
  range: 30,
}

const postDetail: AnalyticsPostDetail = {
  variantId: VARIANT_ID,
  postId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  account: xAccount,
  caption: "We just shipped scheduled analytics",
  publishedAt: "2026-09-28T10:00:00.000Z",
  externalPostUrl: "https://x.com/acme/status/1",
  mediaIds: [],
  syncedAt: "2026-10-01T08:00:00.000Z",
  nextSyncAt: "2026-10-01T14:00:00.000Z",
  tiles: [
    {
      key: "views",
      label: "Views",
      kind: "count",
      value: 18_200,
      isPrimary: true,
      history: [
        { date: "2026-09-29", value: 9_000 },
        { date: "2026-09-30", value: 15_000 },
        { date: "2026-10-01", value: 18_200 },
      ],
    },
    { key: "likes", label: "Likes", kind: "count", value: 640, isPrimary: false, history: [] },
  ],
}

const linkedin = analyticsAccount({
  id: LINKEDIN_ID,
  platform: "LINKEDIN",
  accountName: "Acme Founder",
  followerCount: null,
  unavailable: {
    cause: "NO_API",
    message: "LinkedIn doesn’t share analytics for personal profiles. Only Company Pages have analytics.",
  },
})
const instagram = analyticsAccount({
  id: INSTAGRAM_ID,
  platform: "INSTAGRAM",
  accountName: "acme_ig",
  followerCount: null,
  lastSyncedAt: null,
  needsReconnect: true,
  missingScopes: ["instagram_business_manage_insights"],
})

const fullState = {
  analytics: {
    accounts: [xAccount, linkedin, instagram],
    overviews: {
      [X_ID]: readyOverview,
      [LINKEDIN_ID]: { ...readyOverview, account: linkedin, state: "UNAVAILABLE" as const, followers: null, cards: [], engagement: null, chart: null, calculatedNote: null, capturedAt: null },
      [INSTAGRAM_ID]: { ...readyOverview, account: instagram, state: "AWAITING_FIRST_SYNC" as const, followers: null, cards: [], engagement: null, chart: null, calculatedNote: null, capturedAt: null },
    },
    posts: {
      [X_ID]: postsPage,
      [LINKEDIN_ID]: { ...postsPage, columns: [], rows: [{ ...postsPage.rows[0], caption: "A LinkedIn post", stats: {} }] },
    },
    postDetails: { [VARIANT_ID]: postDetail },
  },
}

test("a brand without channels is asked to connect one", async ({ page }) => {
  await mockApi(page)
  await page.goto("/analytics")
  await expect(page.getByRole("heading", { name: "Connect a channel to see analytics" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Connect a channel" })).toHaveAttribute("href", "/connections")
})

test("the dashboard shows KPIs, a switchable trend chart, posts, and a post's detail", async ({ page }) => {
  const errors = collectConsoleErrors(page)
  const { requests } = await mockApi(page, fullState)
  await page.goto("/analytics")

  // Lands on the first account that has analytics.
  await expect(page.getByRole("button", { name: /Account: Acme on X/ })).toBeVisible()
  await expect(page.getByText("12,480").first()).toBeVisible()
  await expect(page.getByText("Calculated by PostOS", { exact: true })).toBeVisible()
  await expect(page.getByText("4.37%")).toBeVisible()
  await expect(page.getByText("(Likes + Replies + Reposts + Bookmarks) ÷ Views. Not reported by X.")).toBeVisible()
  await expect(page.getByText(/calculated by PostOS, not reported by X/)).toBeVisible()

  // Chart metric chips and the table view.
  const trend = page.getByRole("region", { name: /last 30 days/ })
  await expect(trend.getByRole("img", { name: /Views per day/ })).toBeVisible()
  await trend.getByRole("radio", { name: "Likes" }).click()
  await expect(trend.getByRole("heading", { name: "Likes · last 30 days" })).toBeVisible()
  await trend.getByRole("button", { name: "Show as table" }).click()
  await expect(trend.getByRole("columnheader", { name: "Likes" })).toBeVisible()
  await expect(trend.getByText("Not reported yet").first()).toBeVisible()

  // Range toggle goes into the URL and the request.
  await page.getByRole("radiogroup", { name: "Date range" }).getByRole("radio", { name: "7D" }).click()
  await expect(page).toHaveURL(/range=7/)
  await expect.poll(() => requests.some((r) => r.path.endsWith(`/accounts/${X_ID}/overview`))).toBe(true)

  // Posts table → drawer.
  const posts = page.getByRole("region", { name: "All posts" })
  await expect(posts.getByRole("cell", { name: "18,200" })).toBeVisible()
  await posts.getByRole("button", { name: "We just shipped scheduled analytics" }).click()
  const drawer = page.getByRole("dialog")
  await expect(drawer.getByText("Performance")).toBeVisible()
  await expect(drawer.getByText("18,200")).toBeVisible()
  await expect(drawer.getByRole("link", { name: /View on X/ })).toHaveAttribute("href", "https://x.com/acme/status/1")
  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()

  expect(errors).toEqual([])
})

test("a platform without analytics explains why and still lists its posts", async ({ page }) => {
  await mockApi(page, fullState)
  await page.goto(`/analytics?account=${LINKEDIN_ID}`)
  await expect(page.getByRole("heading", { name: "No analytics for Acme Founder" })).toBeVisible()
  await expect(page.getByText(/doesn’t share analytics for personal profiles/)).toBeVisible()
  await expect(page.getByRole("radiogroup", { name: "Date range" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "A LinkedIn post" })).toBeVisible()
})

test("an account missing insights permissions is asked to reconnect, and switching accounts updates the URL", async ({ page }) => {
  await mockApi(page, fullState)
  await page.goto("/analytics")
  await page.getByRole("button", { name: /Account: Acme on X/ }).click()
  await page.getByRole("menuitemradio", { name: /acme_ig/ }).click()
  await expect(page).toHaveURL(new RegExp(`account=${INSTAGRAM_ID}`))
  await expect(page.getByText("Reconnect acme_ig to see all of its analytics.")).toBeVisible()
  await expect(page.getByRole("heading", { name: "acme_ig is connected" })).toBeVisible()
})

test("an account whose connection expired says so instead of waiting for a sync, and the menu closes on pick", async ({ page }) => {
  const expired = analyticsAccount({ status: "NEEDS_RECONNECT", followerCount: null, lastSyncedAt: null })
  await mockApi(page, {
    analytics: {
      ...fullState.analytics,
      accounts: [expired, instagram],
      overviews: {
        ...fullState.analytics.overviews,
        [X_ID]: { ...readyOverview, account: expired, state: "AWAITING_FIRST_SYNC", followers: null, cards: [], engagement: null, chart: null, calculatedNote: null, capturedAt: null },
      },
    },
  })
  // Lands on the working account, not the expired one.
  await page.goto("/analytics")
  await expect(page.getByRole("button", { name: /Account: acme_ig/ })).toBeVisible()

  await page.getByRole("button", { name: /Account: acme_ig/ }).click()
  await page.getByRole("menuitemradio", { name: /Acme on X/ }).click()
  await expect(page.getByRole("menu")).toBeHidden()
  await expect(page.getByText("Acme on X’s connection has expired.")).toBeVisible()
  await expect(page.getByRole("heading", { name: "No analytics for Acme on X yet" })).toBeVisible()
  await expect(page.getByText("Needs reconnecting")).toBeVisible()
})
