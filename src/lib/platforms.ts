import type { ApiPlatform } from "@/api/types"
import type { PlatformId } from "./types"

export type PlatformMeta = {
  id: PlatformId
  api: ApiPlatform
  name: string
  /** Brand colour, used for tiles and the preview avatars. */
  color: string
  limit: number
  hashtagAdvice: string
  audienceNote: string
  /** The API can link an account for it today. */
  connectable: boolean
}

export const PLATFORMS: Record<PlatformId, PlatformMeta> = {
  x: {
    id: "x",
    api: "X",
    name: "X",
    color: "#0f1419",
    limit: 280,
    hashtagAdvice: "1–2 tags max",
    audienceNote: "Fast, opinionated, punchy hooks",
    connectable: true,
  },
  linkedin: {
    id: "linkedin",
    api: "LINKEDIN",
    name: "LinkedIn",
    color: "#0a66c2",
    limit: 3000,
    hashtagAdvice: "3–5 tags",
    audienceNote: "Narrative, credible, outcome-led",
    connectable: true,
  },
  instagram: {
    id: "instagram",
    api: "INSTAGRAM",
    name: "Instagram",
    color: "#d62976",
    limit: 2200,
    hashtagAdvice: "8–12 tags",
    audienceNote: "Visual-first — needs one JPEG image",
    connectable: true,
  },
  facebook: {
    id: "facebook",
    api: "FACEBOOK",
    name: "Facebook",
    color: "#1877f2",
    limit: 63206,
    hashtagAdvice: "0–2 tags",
    audienceNote: "Community, plain-spoken, link-friendly",
    connectable: true,
  },
  tiktok: {
    id: "tiktok",
    api: "TIKTOK",
    name: "TikTok",
    color: "#111111",
    limit: 2200,
    hashtagAdvice: "4–6 trend tags",
    audienceNote: "Hook in 2 seconds, script-shaped",
    connectable: false,
  },
  youtube: {
    id: "youtube",
    api: "YOUTUBE",
    name: "YouTube",
    color: "#ff0033",
    limit: 5000,
    hashtagAdvice: "3 tags + chapters",
    audienceNote: "Search-led titles, descriptive body",
    connectable: false,
  },
}

export const PLATFORM_LIST = Object.values(PLATFORMS)

export function platformId(api: ApiPlatform): PlatformId {
  return api.toLowerCase() as PlatformId
}

export const TONE_PRESETS = [
  "Direct",
  "Warm",
  "Expert",
  "Playful",
  "Bold",
  "Understated",
  "Technical",
  "Optimistic",
  "Irreverent",
]
