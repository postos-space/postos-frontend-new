import type { Palette, RGB } from "./halftone-renderer"

export type Clip = {
  id: string
  label: string
  /** Seconds. */
  duration: number
  /** Scene seed for the procedural footage. */
  seed: number
  palette: Palette
  /** CSS class for the timeline still (see globals.css). */
  thumb: string
}

function hex(value: string): RGB {
  const n = Number.parseInt(value.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export const CLIPS: readonly Clip[] = [
  {
    id: "signal",
    label: "Signal red",
    duration: 2.4,
    seed: 0.7,
    palette: { ground: hex("#ff1d1d"), line: hex("#ff9aa6"), dot: hex("#ffe6ec") },
    thumb: "thumb-signal",
  },
  {
    id: "shore",
    label: "Shoreline",
    duration: 2.4,
    seed: 3.1,
    palette: { ground: hex("#56707f"), line: hex("#aec2cd"), dot: hex("#f2f4ef") },
    thumb: "thumb-shore",
  },
  {
    id: "meadow",
    label: "Meadow",
    duration: 2.4,
    seed: 5.4,
    palette: { ground: hex("#728a5c"), line: hex("#bccb97"), dot: hex("#eef2da") },
    thumb: "thumb-meadow",
  },
  {
    id: "obsidian",
    label: "Obsidian",
    duration: 2.4,
    seed: 8.2,
    palette: { ground: hex("#08080c"), line: hex("#2f3f9e"), dot: hex("#a6b6ff") },
    thumb: "thumb-obsidian",
  },
  {
    id: "cobalt",
    label: "Cobalt",
    duration: 2.4,
    seed: 11.6,
    palette: { ground: hex("#1b2aff"), line: hex("#6c83ff"), dot: hex("#dfe5ff") },
    thumb: "thumb-cobalt",
  },
]

export const TOTAL_DURATION = CLIPS.reduce((sum, clip) => sum + clip.duration, 0)

/** Seconds each clip spends cross-fading in from the one before it. */
export const CROSSFADE = 0.6

export function clipStart(index: number) {
  let start = 0
  for (let i = 0; i < index; i++) start += CLIPS[i].duration
  return start
}

/** Which clip is playing at `t` (0..TOTAL_DURATION) and how far into it we are. */
export function clipAt(t: number) {
  let start = 0
  for (let index = 0; index < CLIPS.length; index++) {
    const end = start + CLIPS[index].duration
    if (t < end) return { index, local: t - start, start }
    start = end
  }
  const last = CLIPS.length - 1
  return { index: last, local: CLIPS[last].duration, start: TOTAL_DURATION - CLIPS[last].duration }
}

function lerp(a: RGB, b: RGB, k: number): RGB {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

export function mixPalette(a: Palette, b: Palette, k: number): Palette {
  return { ground: lerp(a.ground, b.ground, k), line: lerp(a.line, b.line, k), dot: lerp(a.dot, b.dot, k) }
}

export function toCss([r, g, b]: RGB) {
  return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`
}
