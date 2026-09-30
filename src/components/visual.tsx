import * as React from "react"

import { cn } from "@/lib/cn"
import type { ArtSpec, Ratio } from "@/lib/types"

/**
 * Generated visuals, drawn in CSS from an ArtSpec. Four looks (halftone,
 * poster, orbs, chart) across six grades — enough variety to read as real
 * creative in the library without an image host. Text scales with the frame
 * via container units, so the same art works as a thumbnail or full screen.
 */

const PALETTES = [
  { a: "#ff2a1f", b: "#ff7a5c", ink: "#fff1f3", deep: "#7a0d0a", pop: "#7a5cff" },
  { a: "#1c2bff", b: "#5b6cff", ink: "#e6eaff", deep: "#0a1170", pop: "#ff9a5c" },
  { a: "#6f8a57", b: "#b9c98f", ink: "#f4f7e6", deep: "#243019", pop: "#1b1f14" },
  { a: "#0b0b10", b: "#23284a", ink: "#c9d3ff", deep: "#000000", pop: "#3e5bd6" },
  { a: "#8d5cff", b: "#ff9a78", ink: "#fff5ef", deep: "#3b1a86", pop: "#ffd2bd" },
  { a: "#56707f", b: "#a9bdc7", ink: "#f4f6f1", deep: "#1f2a31", pop: "#d9c9aa" },
] as const

const RATIO_CLASS: Record<Ratio, string> = {
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16]",
}

function rand(seed: number, n: number) {
  const x = Math.sin(seed * 9301 + n * 49297) * 233280
  return x - Math.floor(x)
}

export function Visual({
  art,
  ratio,
  className,
  label = "Brand",
  bare = false,
}: {
  art: ArtSpec
  /** Drop the type and call-to-action, for when a caption is laid over the art. */
  bare?: boolean
  /** Omit to fill the parent instead of keeping an aspect ratio. */
  ratio?: Ratio
  className?: string
  label?: string
}) {
  const p = PALETTES[art.palette]
  return (
    <div
      aria-hidden
      data-bare={bare || undefined}
      className={cn("group/art @container relative isolate overflow-hidden", ratio ? RATIO_CLASS[ratio] : "size-full", className)}
      style={{ background: `linear-gradient(150deg, ${p.a} 0%, ${p.b} 100%)` }}
    >
      {art.style === "halftone" ? <Halftone art={art} p={p} /> : null}
      {art.style === "poster" ? <Poster art={art} p={p} label={label} /> : null}
      {art.style === "orbs" ? <Orbs art={art} p={p} /> : null}
      {art.style === "chart" ? <Chart art={art} p={p} label={label} /> : null}
    </div>
  )
}

type Palette = (typeof PALETTES)[number]

function Halftone({ art, p }: { art: ArtSpec; p: Palette }) {
  const x = 30 + rand(art.seed, 1) * 40
  const y = 30 + rand(art.seed, 2) * 30
  return (
    <>
      <div
        className="art-dots absolute inset-0"
        style={{
          maskImage: `radial-gradient(45% 55% at ${x}% ${y}%, #000 0%, #000 45%, transparent 75%)`,
          WebkitMaskImage: `radial-gradient(45% 55% at ${x}% ${y}%, #000 0%, #000 45%, transparent 75%)`,
        }}
      />
      <div
        className="art-lines absolute inset-0 opacity-70"
        style={{
          maskImage: `radial-gradient(45% 55% at ${x}% ${y}%, transparent 55%, #000 80%)`,
          WebkitMaskImage: `radial-gradient(45% 55% at ${x}% ${y}%, transparent 55%, #000 80%)`,
        }}
      />
      <p
        className="group-data-[bare]/art:hidden absolute inset-x-[7%] bottom-[7%] text-[11cqw] leading-[0.95] font-semibold tracking-[-0.03em] text-balance"
        style={{ color: p.ink }}
      >
        {art.headline}
      </p>
    </>
  )
}

function Poster({ art, p, label }: { art: ArtSpec; p: Palette; label: string }) {
  return (
    <>
      <div className="art-lines absolute inset-0 opacity-40" />
      <div
        className="absolute -right-[20%] -bottom-[25%] size-[80%] rounded-full blur-2xl"
        style={{ background: p.pop, opacity: 0.55 }}
      />
      <p
        className="group-data-[bare]/art:hidden absolute top-[7%] left-[7%] font-mono text-[4cqw] tracking-[0.2em] uppercase"
        style={{ color: p.ink, opacity: 0.8 }}
      >
        {label}
      </p>
      <p
        className="group-data-[bare]/art:hidden absolute inset-x-[7%] top-1/2 -translate-y-1/2 text-[14cqw] leading-[0.9] font-bold tracking-[-0.045em] text-balance uppercase"
        style={{ color: p.ink }}
      >
        {art.headline}
      </p>
      <span
        className="group-data-[bare]/art:hidden absolute right-[7%] bottom-[7%] rounded-full px-[3cqw] py-[1.2cqw] text-[3.6cqw] font-medium"
        style={{ background: p.ink, color: p.deep }}
      >
        Learn more →
      </span>
    </>
  )
}

function Orbs({ art, p }: { art: ArtSpec; p: Palette }) {
  return (
    <>
      {[0, 1, 2].map((n) => (
        <div
          key={n}
          className="absolute rounded-full blur-[6cqw]"
          style={{
            width: `${45 + rand(art.seed, n + 3) * 35}%`,
            height: `${45 + rand(art.seed, n + 6) * 35}%`,
            left: `${rand(art.seed, n + 9) * 60 - 5}%`,
            top: `${rand(art.seed, n + 12) * 60 - 5}%`,
            background: n === 0 ? p.pop : n === 1 ? p.ink : p.deep,
            opacity: n === 1 ? 0.35 : 0.7,
          }}
        />
      ))}
      <div className="art-dots absolute inset-0 opacity-40 mix-blend-overlay" />
      <p
        className="group-data-[bare]/art:hidden absolute inset-x-[8%] top-1/2 -translate-y-1/2 text-center text-[10cqw] leading-[1] font-medium tracking-[-0.03em] text-balance"
        style={{ color: p.ink }}
      >
        {art.headline}
      </p>
    </>
  )
}

function Chart({ art, p, label }: { art: ArtSpec; p: Palette; label: string }) {
  const bars = Array.from({ length: 6 }, (_, n) => 25 + rand(art.seed, n) * 60)
  bars[5] = 92
  return (
    <>
      <p
        className="group-data-[bare]/art:hidden absolute top-[7%] left-[7%] font-mono text-[4cqw] tracking-[0.2em] uppercase"
        style={{ color: p.ink, opacity: 0.75 }}
      >
        {label}
      </p>
      <p
        className="group-data-[bare]/art:hidden absolute inset-x-[7%] top-[15%] text-[9.5cqw] leading-[1] font-semibold tracking-[-0.03em] text-balance"
        style={{ color: p.ink }}
      >
        {art.headline}
      </p>
      <div className="absolute inset-x-[7%] bottom-[7%] flex h-[40%] items-end gap-[3%]">
        {bars.map((height, n) => (
          <div
            key={n}
            className="flex-1 rounded-t-[1.5cqw]"
            style={{
              height: `${height}%`,
              background: n === bars.length - 1 ? p.ink : `color-mix(in srgb, ${p.ink} 30%, transparent)`,
            }}
          />
        ))}
      </div>
    </>
  )
}
