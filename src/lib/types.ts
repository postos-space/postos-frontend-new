/** Channels the PostOS API can draft for (lower-case `ApiPlatform`). */
export type PlatformId = "x" | "linkedin" | "instagram" | "facebook" | "tiktok" | "youtube"

export type Ratio = "1:1" | "4:5" | "16:9" | "9:16"

export type AssetStyle = "halftone" | "poster" | "orbs" | "chart"

/** Decorative visuals are drawn in CSS from this spec (see `components/visual`). */
export type ArtSpec = {
  style: AssetStyle
  palette: 0 | 1 | 2 | 3 | 4 | 5
  /** Short line set on the visual. */
  headline: string
  seed: number
}
