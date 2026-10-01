import type { Scope } from "./services"

/**
 * Query key factory. Client-scoped keys share a `["clients", clientId, …]`
 * prefix, so invalidating a domain (e.g. posts) refreshes lists and details.
 */
export const queryKeys = {
  session: ["session"] as const,

  workspace: (workspaceId: string) => ["workspaces", workspaceId] as const,
  members: (workspaceId: string) => ["workspaces", workspaceId, "members"] as const,
  billing: (workspaceId: string) => ["workspaces", workspaceId, "billing"] as const,
  clients: (workspaceId: string) => ["workspaces", workspaceId, "clients"] as const,

  client: (scope: Scope) => ["clients", scope.clientId] as const,
  brandProfile: (scope: Scope) => ["clients", scope.clientId, "brand-profile"] as const,

  socialAccounts: (scope: Scope) => ["clients", scope.clientId, "social-accounts"] as const,
  facebookPages: (scope: Scope) => ["clients", scope.clientId, "social-accounts", "facebook-pages"] as const,

  conversations: (scope: Scope) => ["clients", scope.clientId, "conversations"] as const,
  conversationList: (scope: Scope) => ["clients", scope.clientId, "conversations", "list"] as const,
  conversation: (scope: Scope, id: string) => ["clients", scope.clientId, "conversations", "detail", id] as const,

  posts: (scope: Scope) => ["clients", scope.clientId, "posts"] as const,
  postList: (scope: Scope) => ["clients", scope.clientId, "posts", "list"] as const,
  post: (scope: Scope, id: string) => ["clients", scope.clientId, "posts", "detail", id] as const,
  postPreview: (scope: Scope, id: string) => ["clients", scope.clientId, "posts", "preview", id] as const,

  media: (scope: Scope) => ["clients", scope.clientId, "media"] as const,
  mediaList: (scope: Scope) => ["clients", scope.clientId, "media", "list"] as const,
  mediaItem: (scope: Scope, id: string) => ["clients", scope.clientId, "media", "item", id] as const,

  analytics: (scope: Scope) => ["clients", scope.clientId, "analytics"] as const,
  analyticsAccounts: (scope: Scope) => ["clients", scope.clientId, "analytics", "accounts"] as const,
  analyticsOverview: (scope: Scope, accountId: string, range: number) =>
    ["clients", scope.clientId, "analytics", "overview", accountId, range] as const,
  analyticsPosts: (scope: Scope, accountId: string, query: object) =>
    ["clients", scope.clientId, "analytics", "posts", accountId, query] as const,
  analyticsPost: (scope: Scope, variantId: string) => ["clients", scope.clientId, "analytics", "post", variantId] as const,
}
