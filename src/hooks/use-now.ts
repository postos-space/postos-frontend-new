import * as React from "react"

let now = 0
let timer: ReturnType<typeof setInterval> | undefined
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!timer) {
    now = Date.now()
    timer = setInterval(() => {
      now = Date.now()
      for (const notify of listeners) notify()
    }, 30_000)
  }
  return () => {
    listeners.delete(listener)
    if (!listeners.size && timer) {
      clearInterval(timer)
      timer = undefined
    }
  }
}

/** Current time in ms, refreshed every 30s — for "due now" and "up next" checks. */
export function useNow() {
  return React.useSyncExternalStore(
    subscribe,
    () => {
      // First read happens before subscribe; cache it so snapshots stay stable.
      if (!now) now = Date.now()
      return now
    },
    () => 0,
  )
}
