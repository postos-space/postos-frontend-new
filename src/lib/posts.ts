import type { PostStatus } from "@/api/types"
import { headline } from "./format"
import { platformId } from "./platforms"
import type { PlatformId } from "./types"

/** How a post's status reads in the UI. */
export type UiStatus =
  | "draft"
  | "awaiting"
  | "scheduled"
  | "publishing"
  | "published"
  | "partial"
  | "failed"
  | "cancelled"

export function uiStatus(status: PostStatus): UiStatus {
  switch (status) {
    case "AWAITING_APPROVAL":
    case "APPROVED":
      return "awaiting"
    case "SCHEDULED":
      return "scheduled"
    case "PUBLISHING":
      return "publishing"
    case "PUBLISHED":
      return "published"
    case "PARTIALLY_PUBLISHED":
      return "partial"
    case "FAILED":
      return "failed"
    case "CANCELLED":
      return "cancelled"
    default:
      return "draft"
  }
}

export const STATUS_LABEL: Record<UiStatus, string> = {
  draft: "draft",
  awaiting: "needs approval",
  scheduled: "scheduled",
  publishing: "publishing",
  published: "published",
  partial: "partly published",
  failed: "failed",
  cancelled: "cancelled",
}

/* Transitions the API allows. */
export const canPublish = (status: PostStatus) => status === "AWAITING_APPROVAL"
export const canSchedule = (status: PostStatus) => status === "AWAITING_APPROVAL" || status === "SCHEDULED"
export const canUnschedule = (status: PostStatus) => status === "SCHEDULED"
export const canCancel = (status: PostStatus) =>
  !["PUBLISHING", "PUBLISHED", "PARTIALLY_PUBLISHED", "CANCELLED"].includes(status)

/** Still being worked on: not queued, not out, not cancelled. */
export const isDraft = (status: PostStatus) =>
  ["DRAFT", "RESEARCHING", "GENERATING", "AWAITING_APPROVAL", "APPROVED", "FAILED"].includes(status)

export const isLive = (status: PostStatus) => status === "PUBLISHED" || status === "PARTIALLY_PUBLISHED"

type HasVariants = { variants: { platform: Parameters<typeof platformId>[0]; text?: string }[] }

export function postPlatforms(post: HasVariants): PlatformId[] {
  return [...new Set(post.variants.map((variant) => platformId(variant.platform)))]
}

/** First line of the first variant's copy. */
export function postHeadline(post: HasVariants, max = 90): string {
  const text = post.variants.find((variant) => variant.text?.trim())?.text ?? ""
  return headline(text, max) || "Untitled post"
}
