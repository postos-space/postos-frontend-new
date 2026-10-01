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

const MIME: Record<string, string> = { "image/jpeg": "JPEG", "image/png": "PNG", "image/gif": "GIF", "image/webp": "WebP" }
const mimeName = (mime: string) => MIME[mime.trim()] ?? mime.trim()

/**
 * A validation problem from the API, in plain words. Falls back to the API's
 * message with internal ids removed.
 */
export function explainIssue(issue: { code: string; message: string }, network: string): string {
  const { code, message } = issue
  switch (code) {
    case "UNSUPPORTED_MEDIA_TYPE": {
      const match = /accepts (.+?) \(media \S+ is ([^)]+)\)/.exec(message)
      if (!match) break
      const accepted = match[1].split(",").map(mimeName).join(" or ")
      return `${network} only accepts ${accepted} images — this one is a ${mimeName(match[2])}. Upload a ${accepted.split(" or ")[0]} version.`
    }
    case "MEDIA_TOO_LARGE": {
      const match = /up to (\S+ ?\S*) \(media \S+ is ([^)]+)\)/.exec(message)
      return match ? `This image is ${match[2]}; ${network} takes files up to ${match[1]}.` : `This image is too large for ${network}.`
    }
    case "ASPECT_RATIO_OUT_OF_RANGE": {
      const match = /between (\S+) and (\S+) \(width\/height\); media \S+ is (\d+)x(\d+)/.exec(message)
      return match
        ? `${network} needs images between ${match[1]}:1 and ${match[2]}:1 (width:height) — this one is ${match[3]}×${match[4]}. Crop it and upload again.`
        : `This image's shape doesn't fit ${network}. Crop it and upload again.`
    }
    case "MEDIA_REQUIRED":
      return `${network} posts need an image — attach one to your message.`
    case "TOO_MANY_MEDIA":
      return `${network} takes fewer images per post — remove one.`
    case "MEDIA_NOT_READY":
      return "An image is still uploading. Try again in a moment."
    case "MEDIA_NOT_SUPPORTED":
      return `Images aren’t supported on ${network} yet — remove the image to post text only.`
    case "EMPTY_TEXT":
      return "This post has no text yet."
    case "PLATFORM_DISABLED":
      return `Publishing to ${network} is turned off.`
  }
  return message.replace(/\s*\(?media [0-9a-f-]{36}[^)]*\)?/gi, "").replace(/\b[A-Z]{2,}\b/g, (word) => (word === network.toUpperCase() ? network : word))
}
