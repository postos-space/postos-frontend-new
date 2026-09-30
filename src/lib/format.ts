import {
  differenceInCalendarDays,
  format,
  formatDistanceToNowStrict,
  isToday,
  isTomorrow,
  isYesterday,
} from "date-fns"

export function compactNumber(value: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value)
}

/** "Today · 09:30", "Tomorrow · 14:00", "Thu 12 Jun · 08:15" */
export function scheduleLabel(iso: string): string {
  const date = new Date(iso)
  const time = format(date, "HH:mm")
  if (isToday(date)) return `Today · ${time}`
  if (isTomorrow(date)) return `Tomorrow · ${time}`
  if (isYesterday(date)) return `Yesterday · ${time}`
  return `${format(date, "EEE d MMM")} · ${time}`
}

export function relativeTime(iso: string): string {
  return formatDistanceToNowStrict(new Date(iso), { addSuffix: true })
}

/** Buckets for campaign history lists. */
export function historyBucket(iso: string): string {
  const days = differenceInCalendarDays(new Date(), new Date(iso))
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days <= 7) return "Previous 7 days"
  if (days <= 30) return "Previous 30 days"
  return format(new Date(iso), "MMMM yyyy")
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function pluralize(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`
}

/** First line of a post, for list rows. */
export function headline(body: string, max = 90): string {
  // Scripts open with a beat label ("HOOK (0–2s): …"); the line after it is the headline.
  const line = (body.split("\n").find((part) => part.trim()) ?? "").replace(/^[A-Z0-9 ]+(\([^)]*\))?:\s*/, "")
  return line.length > max ? `${line.slice(0, max - 1)}…` : line
}
