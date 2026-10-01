/**
 * Shapes returned by the PostOS API (`/api/v1`). Mirrors the backend's
 * OpenAPI schema; keep in sync with `apps/api/openapi.json`.
 */

export type ApiPlatform = "LINKEDIN" | "INSTAGRAM" | "FACEBOOK" | "X" | "TIKTOK" | "YOUTUBE"

export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER"

export type PostStatus =
  | "DRAFT"
  | "RESEARCHING"
  | "GENERATING"
  | "AWAITING_APPROVAL"
  | "APPROVED"
  | "SCHEDULED"
  | "PUBLISHING"
  | "PUBLISHED"
  | "PARTIALLY_PUBLISHED"
  | "FAILED"
  | "CANCELLED"

export type VariantStatus = "DRAFT" | "SCHEDULED" | "PUBLISHING" | "PUBLISHED" | "FAILED" | "NEEDS_REVIEW" | "CANCELLED"

export type Paginated<T> = { items: T[]; nextCursor: string | null }

/* ---------------------------------- Errors --------------------------------- */

export type ApiErrorBody = {
  statusCode: number
  error: string
  message: string
  code: string
  details?: { field: string; message: string }[]
}

/* ----------------------------------- Auth ---------------------------------- */

export type AuthUser = { id: string; name: string; email: string }

export type WorkspaceSummary = { id: string; name: string; slug: string; role: WorkspaceRole }

export type Session = { user: AuthUser; workspaces: WorkspaceSummary[]; csrfToken: string }

export type SignupInput = { name: string; email: string; password: string; workspaceName?: string }

export type LoginInput = { email: string; password: string }

/* -------------------------------- Workspaces ------------------------------- */

export type Workspace = {
  id: string
  name: string
  slug: string
  role?: WorkspaceRole
  createdAt: string
  updatedAt: string
}

export type WorkspaceMember = { id: string; name: string; email: string; role: WorkspaceRole; joinedAt: string }

/* --------------------------------- Clients --------------------------------- */

export type Client = {
  id: string
  workspaceId: string
  name: string
  description: string | null
  website: string | null
  timezone: string
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export type ClientInput = { name: string; description?: string; website?: string; timezone?: string }

export type BrandProfile = {
  id: string
  clientId: string
  tone: string | null
  audience: string | null
  industry: string | null
  description: string | null
  guidelines: string | null
  doList: string[]
  dontList: string[]
  createdAt: string
  updatedAt: string
}

export type BrandProfileInput = {
  tone?: string
  audience?: string
  industry?: string
  description?: string
  guidelines?: string
  doList?: string[]
  dontList?: string[]
}

/* ----------------------------- Social accounts ----------------------------- */

export type SocialAccountStatus = "ACTIVE" | "NEEDS_RECONNECT" | "DISCONNECTED"

export type SocialAccount = {
  id: string
  platform: ApiPlatform
  accountName: string
  accountType: "PERSON" | "ORGANIZATION"
  avatarUrl: string | null
  status: SocialAccountStatus
  tokenExpiresAt: string | null
  lastError: string | null
  createdAt: string
  updatedAt: string
}

export type AuthorizeResponse = { url: string; expiresInSeconds: number }

export type FacebookPage = { pageId: string; name: string; category?: string | null; pictureUrl?: string | null }

/* ---------------------------------- Media ---------------------------------- */

export type MediaMimeType = "image/jpeg" | "image/png"

export type Media = {
  id: string
  status: "PENDING" | "READY" | "FAILED"
  mimeType: string
  sizeBytes: number
  width: number | null
  height: number | null
  originalFilename: string | null
  failureReason: string | null
  previewUrl: string | null
  createdAt: string
}

export type CreateUploadInput = { fileName: string; mimeType: MediaMimeType; sizeBytes: number }

export type CreateUploadResponse = {
  mediaId: string
  uploadUrl: string
  method: "PUT"
  headers: Record<string, string>
  expiresInSeconds: number
}

/* ------------------------------ Conversations ------------------------------ */

export type ConversationListItem = {
  id: string
  title: string | null
  updatedAt: string
  lastMessagePreview: string | null
}

export type MessageAttachment = { mediaId: string; [key: string]: unknown }

export type ConversationMessage = {
  id: string
  role: "USER" | "ASSISTANT" | "TOOL" | "SYSTEM"
  content: { text?: string; attachments?: MessageAttachment[] }
  createdAt: string
}

export type ConversationPostVariant = {
  id: string
  platform: ApiPlatform
  status: VariantStatus
  accountName: string
  externalPostId: string | null
  externalPostUrl: string | null
}

export type ConversationPost = {
  id: string
  status: PostStatus
  createdAt: string
  variants: ConversationPostVariant[]
}

export type Conversation = {
  id: string
  workspaceId: string
  clientId: string
  title: string | null
  createdAt: string
  updatedAt: string
}

export type ConversationDetail = Conversation & {
  messages: ConversationMessage[]
  nextMessagesCursor: string | null
  posts: ConversationPost[]
}

export type SendMessageInput = { message: string; mediaIds?: string[] }

export type SendMessageResponse = { reply: string; post?: ConversationPost | null; agentRunId: string }

/* ---------------------------------- Posts ---------------------------------- */

export type PostVariantSummary = {
  id: string
  platform: ApiPlatform
  accountName: string
  status: VariantStatus
  text: string
  validation: string
  externalPostUrl: string | null
  publishedAt: string | null
}

export type PostSummary = {
  id: string
  status: PostStatus
  scheduledAt: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  variants: PostVariantSummary[]
}

export type PublishAttempt = {
  attemptNumber: number
  status: "STARTED" | "SUCCEEDED" | "FAILED_RETRYABLE" | "FAILED_PERMANENT" | "UNKNOWN"
  errorCode: string | null
  errorMessage: string | null
  requestSentAt: string | null
  finishedAt: string | null
  createdAt: string
}

export type PostDetailVariant = PostVariantSummary & {
  externalPostId: string | null
  publishAttempts: PublishAttempt[]
}

export type PostDetail = Omit<PostSummary, "variants"> & {
  workspaceId: string
  clientId: string
  conversationId: string | null
  variants: PostDetailVariant[]
}

export type PostVariantPreview = {
  id: string
  platform: ApiPlatform
  accountName: string
  sanitizedText: string
  text: string
  rawLength: number
  sanitizedLength: number
  limit: number | null
  mediaIds: string[]
  validationStatus: string
  errors: { field: string; code: string; message: string }[]
}

export type PostPreview = { postId: string; variants: PostVariantPreview[] }

type PlatformOutcome = { platform: ApiPlatform; accountName: string }

export type PublishResponse = {
  postId: string
  postStatus: PostStatus
  published: (PlatformOutcome & { externalPostId?: string; url?: string })[]
  failed: (PlatformOutcome & { reason: string })[]
  needsReview: (PlatformOutcome & { reason: string })[]
}

export type ScheduleWarning = {
  code: "ACCOUNT_NEEDS_RECONNECT" | "TOKEN_EXPIRES_BEFORE_SCHEDULE" | "CLOSE_TO_OTHER_POST"
  message: string
  platform?: ApiPlatform
  accountName?: string
}

export type ScheduleResponse = {
  id: string
  status: PostStatus
  scheduledAt: string
  timezone: string
  scheduledAtLocal: string
  warnings: ScheduleWarning[]
}

export type PostStatusResponse = { id: string; status: PostStatus }

/* --------------------------------- Billing --------------------------------- */

export type BillingPlan = "FREE" | "CREATOR" | "AGENCY"

export type PaidPlan = Exclude<BillingPlan, "FREE">

export type BillingInterval = "MONTHLY" | "YEARLY"

/** `amount` is in the smallest currency unit (paise for INR). */
export type PlanPrice = { plan: PaidPlan; interval: BillingInterval; amount: number; currency: string }

export type Payment = {
  id: string
  plan: PaidPlan
  interval: BillingInterval
  amount: number
  currency: string
  status: "CREATED" | "PAID" | "FAILED"
  paidAt: string | null
  periodEnd: string | null
  createdAt: string
}

export type Billing = {
  /** The plan in force now; a lapsed paid plan reads FREE. */
  plan: BillingPlan
  interval: BillingInterval | null
  renewsAt: string | null
  checkoutEnabled: boolean
  testMode: boolean
  prices: PlanPrice[]
  payments: Payment[]
}

export type CheckoutInput = { plan: PaidPlan; interval: BillingInterval }

export type Checkout = {
  keyId: string
  orderId: string
  amount: number
  currency: string
  plan: PaidPlan
  interval: BillingInterval
  description: string
  prefill: { name: string; email: string }
}

export type ConfirmPaymentInput = { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }

/* -------------------------------- Analytics -------------------------------- */

export type AnalyticsRange = 7 | 30 | 90
export type MetricKind = "count" | "percent"

export type AnalyticsUnavailable = { cause: "NO_API" | "UNSUPPORTED"; message: string }

export type AnalyticsAccount = {
  id: string
  platform: ApiPlatform
  accountType: "PERSON" | "ORGANIZATION"
  accountName: string
  avatarUrl: string | null
  status: SocialAccountStatus
  followerCount: number | null
  lastSyncedAt: string | null
  /** Must reconnect to grant analytics permissions; publishing is unaffected. */
  needsReconnect: boolean
  missingScopes: string[]
  unavailable: AnalyticsUnavailable | null
}

export type DerivedMetric = {
  value: number
  /** % change vs the previous window of the same length (0 with no baseline). */
  delta: number
  /** One value per day, oldest first; null = not reported yet. */
  series: (number | null)[]
  kind: MetricKind
  averaged: boolean
  estimated: boolean
}

export type MetricCard = { metric: string; label: string; derived: DerivedMetric }

export type AnalyticsOverview = {
  account: AnalyticsAccount
  range: AnalyticsRange
  state: "READY" | "AWAITING_FIRST_SYNC" | "UNAVAILABLE"
  followers: { total: number | null; growthMetric: "follows" | "followers" | null; growth: DerivedMetric | null } | null
  cards: MetricCard[]
  engagement: { rate: DerivedMetric; formula: string | null; parts: MetricCard[] } | null
  chart: { labels: string[]; defaultMetric: string; metrics: MetricCard[] } | null
  calculatedNote: string | null
  capturedAt: string | null
}

export type MetricColumn = { key: string; label: string; kind: MetricKind }

export type AnalyticsPostRow = {
  variantId: string
  postId: string
  caption: string
  publishedAt: string
  externalPostUrl: string | null
  mediaId: string | null
  stats: Record<string, number>
}

export type AnalyticsPostsRange = "7" | "30" | "90" | "all"

export type AnalyticsPostsQuery = {
  range?: AnalyticsPostsRange
  sort?: string
  dir?: "asc" | "desc"
  page?: number
  pageSize?: number
}

export type AnalyticsPostsPage = {
  columns: MetricColumn[]
  rows: AnalyticsPostRow[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  sort: string
  dir: "asc" | "desc"
  range: AnalyticsRange | null
}

export type AnalyticsPostDetail = {
  variantId: string
  postId: string
  account: AnalyticsAccount
  caption: string
  publishedAt: string
  externalPostUrl: string | null
  mediaIds: string[]
  syncedAt: string | null
  nextSyncAt: string | null
  tiles: {
    key: string
    label: string
    kind: MetricKind
    value: number | null
    isPrimary: boolean
    history: { date: string; value: number }[]
  }[]
}
