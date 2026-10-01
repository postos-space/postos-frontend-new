import type { Page, Route } from "@playwright/test"

import type {
  AnalyticsAccount,
  AnalyticsOverview,
  AnalyticsPostDetail,
  AnalyticsPostsPage,
  Billing,
  BrandProfile,
  Client,
  ConversationDetail,
  ConversationListItem,
  Media,
  PostDetail,
  PostPreview,
  PostSummary,
  Session,
  SocialAccount,
  WorkspaceMember,
} from "../../src/api/types"

export const API_URL = "http://localhost:4000/api/v1"

const NOW = "2026-10-01T09:00:00.000Z"
const WORKSPACE_ID = "11111111-1111-4111-8111-111111111111"
const CLIENT_ID = "22222222-2222-4222-8222-222222222222"

/** A 1×1 PNG, so image tags have something real to load. */
export const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

export type MockState = {
  signedIn: boolean
  session: Session
  members: WorkspaceMember[]
  clients: Client[]
  profile: BrandProfile | null
  accounts: SocialAccount[]
  media: Media[]
  posts: PostSummary[]
  postDetails: PostDetail[]
  previews: PostPreview[]
  conversations: ConversationListItem[]
  conversationDetails: ConversationDetail[]
  billing: Billing
  analytics: {
    accounts: AnalyticsAccount[]
    /** Keyed by account id. */
    overviews: Record<string, AnalyticsOverview>
    /** Keyed by account id; served for every query. */
    posts: Record<string, AnalyticsPostsPage>
    /** Keyed by variant id. */
    postDetails: Record<string, AnalyticsPostDetail>
  }
}

export type RecordedRequest = { method: string; path: string; body: unknown }

export function client(overrides: Partial<Client> = {}): Client {
  return {
    id: CLIENT_ID,
    workspaceId: WORKSPACE_ID,
    name: "Test Brand",
    description: "Small-batch coffee",
    website: "https://example.com",
    timezone: "UTC",
    archivedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function billing(overrides: Partial<Billing> = {}): Billing {
  return {
    plan: "FREE",
    interval: null,
    renewsAt: null,
    checkoutEnabled: true,
    testMode: true,
    prices: [
      { plan: "CREATOR", interval: "MONTHLY", amount: 149900, currency: "INR" },
      { plan: "CREATOR", interval: "YEARLY", amount: 1499000, currency: "INR" },
      { plan: "AGENCY", interval: "MONTHLY", amount: 799900, currency: "INR" },
      { plan: "AGENCY", interval: "YEARLY", amount: 7999000, currency: "INR" },
    ],
    payments: [],
    ...overrides,
  }
}

export function media(overrides: Partial<Media> = {}): Media {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    status: "READY",
    mimeType: "image/png",
    sizeBytes: 2048,
    width: 640,
    height: 640,
    originalFilename: "photo.png",
    failureReason: null,
    previewUrl: PIXEL,
    createdAt: NOW,
    ...overrides,
  }
}

export function account(overrides: Partial<SocialAccount> = {}): SocialAccount {
  return {
    id: "44444444-4444-4444-8444-444444444444",
    platform: "LINKEDIN",
    accountName: "Test Person",
    accountType: "PERSON",
    avatarUrl: null,
    status: "ACTIVE",
    tokenExpiresAt: null,
    lastError: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function defaults(): MockState {
  return {
    signedIn: true,
    session: {
      user: { id: "55555555-5555-4555-8555-555555555555", name: "Test User", email: "test@example.com" },
      workspaces: [{ id: WORKSPACE_ID, name: "Test Workspace", slug: "test", role: "OWNER" }],
      csrfToken: "test-csrf",
    },
    members: [],
    clients: [client()],
    profile: null,
    accounts: [],
    media: [],
    posts: [],
    postDetails: [],
    previews: [],
    conversations: [],
    conversationDetails: [],
    billing: billing(),
    analytics: { accounts: [], overviews: {}, posts: {}, postDetails: {} },
  }
}

const json = (route: Route, status: number, body?: unknown) =>
  route.fulfill({ status, contentType: "application/json", body: body === undefined ? "" : JSON.stringify(body) })

const notFound = (route: Route, what: string) =>
  json(route, 404, { statusCode: 404, error: "Not Found", message: `${what} not found`, code: "NOT_FOUND" })

/**
 * Serves the PostOS API from memory for one page. Unknown endpoints answer 501
 * (code UNMOCKED) so a test never silently reaches a real backend.
 */
export async function mockApi(page: Page, overrides: Partial<MockState> = {}) {
  const state: MockState = { ...defaults(), ...overrides }
  const requests: RecordedRequest[] = []

  await page.route(`${API_URL}/**`, async (route) => {
    const request = route.request()
    const method = request.method()
    const path = new URL(request.url()).pathname.replace("/api/v1", "")
    const body = request.postData() ? request.postDataJSON() : undefined
    requests.push({ method, path, body })
    const parts = path.split("/").filter(Boolean)

    if (path === "/auth/me") return state.signedIn ? json(route, 200, state.session) : json(route, 401, { code: "AUTH_REQUIRED" })
    if (path === "/auth/refresh") return state.signedIn ? json(route, 200, { csrfToken: "test-csrf" }) : json(route, 401, { code: "AUTH_REQUIRED" })
    if (path === "/auth/logout") {
      state.signedIn = false
      return json(route, 204)
    }

    // /workspaces/:w[/members]
    if (parts[0] === "workspaces" && parts.length === 2) {
      const summary = state.session.workspaces[0]
      return json(route, 200, { ...summary, createdAt: NOW, updatedAt: NOW })
    }
    if (parts[0] === "workspaces" && parts[2] === "members") return json(route, 200, state.members)

    // /workspaces/:w/billing[/checkout|/confirm]
    if (parts[0] === "workspaces" && parts[2] === "billing") {
      if (parts.length === 3) return json(route, 200, state.billing)
      if (parts[3] === "checkout") {
        const { plan, interval } = body as { plan: "CREATOR" | "AGENCY"; interval: "MONTHLY" | "YEARLY" }
        const price = state.billing.prices.find((entry) => entry.plan === plan && entry.interval === interval)!
        return json(route, 201, {
          keyId: "rzp_test_mock",
          orderId: "order_mock1",
          amount: price.amount,
          currency: price.currency,
          plan,
          interval,
          description: `PostOS ${plan}`,
          prefill: { name: state.session.user.name, email: state.session.user.email },
        })
      }
      if (parts[3] === "confirm") {
        const order = requests.findLast((entry) => entry.path.endsWith("/billing/checkout"))?.body as {
          plan: "CREATOR" | "AGENCY"
          interval: "MONTHLY" | "YEARLY"
        }
        state.billing = { ...state.billing, plan: order.plan, interval: order.interval, renewsAt: "2026-11-01T09:00:00.000Z" }
        return json(route, 200, state.billing)
      }
    }

    // /workspaces/:w/clients[/:c[/...]]
    if (parts[0] === "workspaces" && parts[2] === "clients") {
      if (parts.length === 3) return json(route, 200, { items: state.clients, nextCursor: null })
      const current = state.clients.find((item) => item.id === parts[3])
      if (!current) return notFound(route, "Client")
      const rest = parts.slice(4)

      if (rest.length === 0 && method === "PATCH") {
        // Like the API: undefined fields are left alone, empty strings are stored.
        Object.assign(current, Object.fromEntries(Object.entries(body ?? {}).filter(([, value]) => value !== undefined)))
        return json(route, 200, current)
      }
      if (rest[0] === "brand-profile") {
        if (method === "PUT") {
          state.profile = {
            id: "66666666-6666-4666-8666-666666666666",
            clientId: current.id,
            tone: null,
            audience: null,
            industry: null,
            description: null,
            guidelines: null,
            doList: [],
            dontList: [],
            createdAt: NOW,
            ...state.profile,
            ...(body as Partial<BrandProfile>),
            updatedAt: new Date().toISOString(),
          }
          return json(route, 200, state.profile)
        }
        return state.profile ? json(route, 200, state.profile) : notFound(route, "Brand profile")
      }
      if (rest[0] === "social-accounts" && rest.length === 1) return json(route, 200, state.accounts)
      if (rest[0] === "analytics") {
        const { analytics } = state
        if (rest[1] === "accounts" && rest.length === 2) return json(route, 200, analytics.accounts)
        if (rest[1] === "accounts" && rest[3] === "overview") {
          const overview = analytics.overviews[rest[2]]
          return overview ? json(route, 200, overview) : notFound(route, "Account")
        }
        if (rest[1] === "accounts" && rest[3] === "posts") {
          const page = analytics.posts[rest[2]]
          return page ? json(route, 200, page) : notFound(route, "Account")
        }
        if (rest[1] === "posts") {
          const detail = analytics.postDetails[rest[2]]
          return detail ? json(route, 200, detail) : notFound(route, "Post")
        }
      }
      if (rest[0] === "media") {
        if (rest.length === 1) return json(route, 200, { items: state.media, nextCursor: null })
        const item = state.media.find((entry) => entry.id === rest[1])
        if (!item) return notFound(route, "Media")
        if (method === "DELETE") {
          state.media = state.media.filter((entry) => entry.id !== item.id)
          return json(route, 204)
        }
        return json(route, 200, item)
      }
      if (rest[0] === "posts") {
        if (rest.length === 1) return json(route, 200, { items: state.posts, nextCursor: null })
        if (rest[2] === "preview") {
          const preview = state.previews.find((entry) => entry.postId === rest[1])
          return preview ? json(route, 200, preview) : notFound(route, "Post")
        }
        const detail = state.postDetails.find((entry) => entry.id === rest[1])
        return detail ? json(route, 200, detail) : notFound(route, "Post")
      }
      if (rest[0] === "conversations") {
        if (rest.length === 1) return json(route, 200, { items: state.conversations, nextCursor: null })
        const detail = state.conversationDetails.find((entry) => entry.id === rest[1])
        return detail ? json(route, 200, detail) : notFound(route, "Conversation")
      }
    }

    return json(route, 501, { statusCode: 501, error: "Not Implemented", message: `Unmocked ${method} ${path}`, code: "UNMOCKED" })
  })

  return { state, requests }
}

export type CheckoutMode = "success" | "dismiss" | "fail"

/**
 * Replaces Razorpay's checkout.js with a stub that answers at once: pays,
 * closes, or reports a failed attempt and closes. The options the app passed
 * are kept on `window.__rzpOptions`.
 */
export async function stubRazorpay(page: Page, mode: CheckoutMode = "success") {
  await page.route("https://checkout.razorpay.com/v1/checkout.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
        window.Razorpay = function (options) { this.options = options; this.handlers = {}; window.__rzpOptions = options; };
        window.Razorpay.prototype.on = function (event, callback) { this.handlers[event] = callback; };
        window.Razorpay.prototype.open = function () {
          const options = this.options, handlers = this.handlers;
          setTimeout(() => {
            if (${JSON.stringify(mode)} === "success") {
              options.handler({ razorpay_order_id: options.order_id, razorpay_payment_id: "pay_mock1", razorpay_signature: "sig_mock" });
            } else {
              if (${JSON.stringify(mode)} === "fail") handlers["payment.failed"]?.({ error: { description: "Card declined." } });
              options.modal.ondismiss();
            }
          }, 50);
        };`,
    }),
  )
}

/** Console errors, collected from page load onwards. */
export function collectConsoleErrors(page: Page) {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`))
  return errors
}
