"use client"

import type { PlatformId } from "@/lib/types"
import { FacebookPreview } from "./facebook"
import { InstagramPreview } from "./instagram"
import { LinkedInPreview } from "./linkedin"
import type { PreviewProps } from "./shared"
import { TikTokPreview } from "./tiktok"
import { XPreview } from "./x"
import { YouTubePreview } from "./youtube"

const PREVIEWS: Record<PlatformId, (props: PreviewProps) => React.ReactNode> = {
  x: XPreview,
  linkedin: LinkedInPreview,
  instagram: InstagramPreview,
  facebook: FacebookPreview,
  tiktok: TikTokPreview,
  youtube: YouTubePreview,
}

/** The draft exactly as it will appear in its network's feed. */
export function PostPreview(props: PreviewProps) {
  const Preview = PREVIEWS[props.post.platform]
  return <Preview {...props} />
}
