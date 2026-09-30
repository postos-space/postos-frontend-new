import type { ArtSpec, AssetStyle } from "./types"

const STYLES: AssetStyle[] = ["halftone", "poster", "orbs", "chart"]

function clamp(text: string, max: number) {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`
}

/** A deterministic decorative visual for a headline, e.g. playbook cards. */
export function makeArt(headline: string, seed: number): ArtSpec {
  return {
    style: STYLES[seed % STYLES.length],
    palette: (seed % 6) as ArtSpec["palette"],
    headline: clamp(headline, 34),
    seed,
  }
}
