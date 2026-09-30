import * as React from "react"

const subscribe = () => () => {}

/**
 * False on the server and during hydration, true afterwards. UI preferences live
 * in localStorage, so anything that reads it waits for this to avoid a mismatch.
 */
export function useHydrated() {
  return React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
