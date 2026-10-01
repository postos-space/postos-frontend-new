"use client"

import { useNow } from "@/hooks/use-now"
import { relativeTime } from "@/lib/format"

/** "5 minutes ago", kept current while the page stays open (refreshes every 30s). */
export function TimeAgo({ iso }: { iso: string }) {
  useNow()
  return <>{relativeTime(iso)}</>
}
