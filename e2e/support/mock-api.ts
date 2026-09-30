import type { Page, Route } from "@playwright/test"

import type {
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

/** Console errors, collected from page load onwards. */
export function collectConsoleErrors(page: Page) {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`))
  return errors
}
