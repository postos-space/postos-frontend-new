import { addDays, isBefore, setHours, setMinutes, startOfDay } from "date-fns"

/** Default posting slots, in the viewer's local time. */
export const BEST_TIMES = ["09:00", "13:00", "17:30"]

export function combine(day: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number)
  return setMinutes(setHours(startOfDay(day), hours || 0), minutes || 0)
}

/** The next best-time slot that is at least a few minutes out and isn't taken. */
export function nextBestSlot(taken: Iterable<string> = [], times = BEST_TIMES): Date {
  const used = new Set(taken)
  // The API wants schedules at least a minute ahead; leave room for the request.
  const earliest = new Date(Date.now() + 5 * 60_000)
  for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
    for (const time of times) {
      const candidate = combine(addDays(new Date(), dayOffset), time)
      if (isBefore(candidate, earliest)) continue
      if (used.has(candidate.toISOString())) continue
      return candidate
    }
  }
  return addDays(new Date(), 1)
}

/** Assign each id the next free best-time slot, in order. */
export function staggerSlots(ids: string[], taken: string[]) {
  const used = new Set(taken)
  return ids.map((id) => {
    const slot = nextBestSlot(used)
    used.add(slot.toISOString())
    return { id, iso: slot.toISOString() }
  })
}
