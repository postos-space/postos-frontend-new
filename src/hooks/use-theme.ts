import * as React from "react"

export type Theme = "light" | "dark"

/** Read by the inline script in the root layout, written by the theme toggle. */
export const THEME_STORAGE_KEY = "theme"

/**
 * Runs before first paint. The server renders `<html class="dark">` (the
 * default), and this drops the class when the visitor last picked light.
 */
export const THEME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="light")document.documentElement.classList.remove("dark")}catch(e){}})()`

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}

/** The live theme, from the `dark` class on <html>. Dark on the server. */
export function useTheme(): Theme {
  return React.useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "dark",
  )
}
