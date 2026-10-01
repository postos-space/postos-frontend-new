"use client"

import * as React from "react"

import { cn } from "@/lib/cn"
import {
  CLIPS,
  CROSSFADE,
  TOTAL_DURATION,
  clipAt,
  clipStart,
  mixPalette,
  toCss,
} from "./clips"
import { createHalftoneRenderer, type HalftoneRenderer } from "./halftone-renderer"

/** Where the playhead sits on first paint: matches the reference frame. */
const START_AT = 1.25

const RULER_LABELS = [0, 2, 4, 6, 8, 10, 12]
// Half-second ticks; a labelled second shows its label in place of the tick.
const RULER_TICKS = Array.from({ length: TOTAL_DURATION * 2 + 1 }, (_, i) => i / 2).filter(
  (tick) => !RULER_LABELS.includes(tick),
)

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  const cs = Math.floor((seconds % 1) * 100)
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches
}

function ease(x: number) {
  const k = Math.min(1, Math.max(0, x))
  return k * k * (3 - 2 * k)
}

/**
 * The decorative "video" beside the auth form: procedural footage run through a
 * halftone shader, with a video-editor timeline scrubbing across five graded
 * clips. Pass `videoSrc` to screen real footage through the same effect.
 */
export function Showreel({ className, videoSrc }: { className?: string; videoSrc?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const fallbackRef = React.useRef<HTMLDivElement>(null)
  const playheadRef = React.useRef<HTMLDivElement>(null)
  const clockRef = React.useRef<HTMLSpanElement>(null)

  // Honour reduced motion: start on a still frame and let the user press play.
  const reducedMotion = React.useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false)
  const [userPlaying, setUserPlaying] = React.useState<boolean | null>(null)
  const playing = userPlaying ?? !reducedMotion

  // The loop reads these every frame; React state only mirrors what the markup needs.
  const playheadTime = React.useRef(START_AT)
  const playingRef = React.useRef(playing)
  const dirty = React.useRef(true)
  const activeRef = React.useRef(clipAt(START_AT).index)

  const [active, setActive] = React.useState(() => clipAt(START_AT).index)
  const [status, setStatus] = React.useState<"loading" | "ready" | "fallback">("loading")

  React.useEffect(() => {
    playingRef.current = playing
    const video = videoRef.current
    if (!video) return
    if (playing) void video.play().catch(() => {})
    else video.pause()
  }, [playing])

  const togglePlaying = React.useCallback(() => setUserPlaying(!playing), [playing])

  const seek = React.useCallback((index: number) => {
    // Land just past the cross-fade so the chosen grade shows immediately.
    playheadTime.current = clipStart(index) + CROSSFADE + 0.05
    dirty.current = true
  }, [])

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const renderer: HalftoneRenderer | null = createHalftoneRenderer(canvas)
    renderer?.setVideo(videoRef.current)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      renderer?.resize(rect.width, rect.height, Math.min(window.devicePixelRatio || 1, 2))
      dirty.current = true
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    let motion = 0
    let last = performance.now()
    let frame = 0
    let onScreen = true
    let firstPaint = true

    const draw = () => {
      const t = playheadTime.current
      const { index, local } = clipAt(t)
      const prev = (index - 1 + CLIPS.length) % CLIPS.length
      const blend = ease(local / CROSSFADE)
      const palette = mixPalette(CLIPS[prev].palette, CLIPS[index].palette, blend)

      if (renderer) {
        renderer.render({
          time: motion,
          palette,
          seedFrom: CLIPS[prev].seed,
          seedTo: CLIPS[index].seed,
          blend,
        })
      } else if (fallbackRef.current) {
        fallbackRef.current.style.backgroundColor = toCss(palette.ground)
      }

      if (playheadRef.current) playheadRef.current.style.left = `${(t / TOTAL_DURATION) * 100}%`
      if (clockRef.current) clockRef.current.textContent = formatTime(t)
      if (index !== activeRef.current) {
        activeRef.current = index
        setActive(index)
      }
      if (firstPaint) {
        firstPaint = false
        setStatus(renderer ? "ready" : "fallback")
      }
    }

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (playingRef.current) {
        playheadTime.current = (playheadTime.current + dt) % TOTAL_DURATION
        motion += dt
        dirty.current = true
      }
      if (dirty.current) {
        dirty.current = false
        draw()
      }
      frame = requestAnimationFrame(tick)
    }

    // Only spend GPU while the panel is actually visible.
    const start = () => {
      if (frame || !onScreen || document.hidden) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    const intersection = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) start()
      else stop()
    })
    intersection.observe(canvas)
    const onVisibility = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVisibility)
    start()
    // Paint one still even if the tab opened in the background (rAF won't fire there).
    const firstFrame = window.setTimeout(() => {
      if (!firstPaint) return
      dirty.current = false
      draw()
    }, 0)

    return () => {
      window.clearTimeout(firstFrame)
      stop()
      observer.disconnect()
      intersection.disconnect()
      document.removeEventListener("visibilitychange", onVisibility)
      renderer?.dispose()
    }
  }, [])

  const activeClip = CLIPS[active]
  const rangeStart = clipStart(active)

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-[36px] bg-[#ff1d1d]",
        className,
      )}
    >
      {videoSrc ? (
        <video
          ref={videoRef}
          src={videoSrc}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          aria-hidden
          className="pointer-events-none absolute size-px opacity-0"
        />
      ) : null}

      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700",
          status === "ready" ? "opacity-100" : "opacity-0",
        )}
      />
      {status === "fallback" ? (
        <div
          ref={fallbackRef}
          aria-hidden
          className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgb(255_255_255/0.22)_0_1px,transparent_1px_6px)] transition-colors duration-500"
        />
      ) : null}

      {/* ------------------------------------------------------------------ */}
      {/*  Editor timeline                                                    */}
      {/* ------------------------------------------------------------------ */}
      <div className="absolute inset-x-0 bottom-[15%] flex justify-center px-6">
        <div
          role="group"
          aria-label="Showreel timeline"
          className="animate-rise-in w-[75%] min-w-[360px] max-w-[760px] rounded-[18px] bg-[#111112]/95 px-2.5 pt-2 pb-2.5 text-white shadow-[0_24px_60px_-18px_rgb(0_0_0/0.55)] ring-1 ring-white/5 backdrop-blur"
          style={{ animationDelay: "250ms" }}
        >
          {/* Transport bar */}
          <div className="flex items-center gap-2.5 px-0.5 font-mono text-[9.5px] leading-none tracking-tight text-white/70">
            <button
              type="button"
              onClick={togglePlaying}
              aria-label={playing ? "Pause showreel" : "Play showreel"}
              className="flex size-[22px] items-center justify-center rounded-[6px] bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {playing ? (
                <svg viewBox="0 0 10 10" className="size-2" aria-hidden>
                  <rect x="1.5" y="1" width="2.2" height="8" rx="0.6" fill="currentColor" />
                  <rect x="6.3" y="1" width="2.2" height="8" rx="0.6" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 10 10" className="size-2" aria-hidden>
                  <path d="M2.5 1.2v7.6a.5.5 0 0 0 .77.42l6-3.8a.5.5 0 0 0 0-.84l-6-3.8a.5.5 0 0 0-.77.42Z" fill="currentColor" />
                </svg>
              )}
            </button>
            <span className="tabular-nums">
              <span ref={clockRef} className="text-white/90">
                {formatTime(START_AT)}
              </span>{" "}
              / {formatTime(TOTAL_DURATION).slice(0, 5)}
            </span>
            <span aria-hidden className="h-3 w-px bg-white/15" />
            <span className="flex items-center gap-1.5">
              <span className="text-white/50">Dur</span>
              <span className="rounded-[4px] bg-white/12 px-1 py-[3px] text-white tabular-nums">
                {activeClip.duration}
              </span>
              <span className="text-white/50">sec</span>
            </span>
            <span className="ml-auto truncate text-white/40">{activeClip.label}</span>
          </div>

          <div className="relative mt-2">
            {/* Ruler */}
            <div aria-hidden className="relative h-[18px]">
              {/* Selected range = the playing clip */}
              <div
                className="absolute top-[3px] h-[9px] rounded-[4px] bg-white/[0.14] ring-1 ring-white/10 transition-[left,width] duration-300 ease-out"
                style={{
                  left: `${(rangeStart / TOTAL_DURATION) * 100}%`,
                  width: `${(activeClip.duration / TOTAL_DURATION) * 100}%`,
                }}
              />
              {RULER_TICKS.map((tick) => (
                <span
                  key={tick}
                  className={cn(
                    "absolute top-[5px] w-px -translate-x-1/2 bg-white/25",
                    tick % 1 === 0 ? "h-[5px]" : "h-[3px] translate-y-px",
                  )}
                  style={{ left: `${(tick / TOTAL_DURATION) * 100}%` }}
                />
              ))}
              {RULER_LABELS.map((label, i) => (
                <span
                  key={label}
                  className={cn(
                    "absolute top-[5px] font-mono text-[7px] leading-none text-white/45",
                    // Centred on its second; the ends tuck inward to stay on the bar.
                    i === 0 ? "translate-x-0.5" : i === RULER_LABELS.length - 1 ? "-translate-x-[calc(100%+2px)]" : "-translate-x-1/2",
                  )}
                  style={{ left: `${(label / TOTAL_DURATION) * 100}%` }}
                >
                  {label}s
                </span>
              ))}
            </div>

            {/* Clips */}
            <div className="mt-1.5 grid grid-cols-5 gap-2">
              {CLIPS.map((clip, index) => (
                <button
                  key={clip.id}
                  type="button"
                  onClick={() => seek(index)}
                  aria-label={`Jump to clip ${index + 1}: ${clip.label}`}
                  aria-pressed={index === active}
                  className={cn(
                    "thumb aspect-square rounded-[14px] transition-[transform,box-shadow,filter] duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                    clip.thumb,
                    index === active
                      ? "scale-[0.97] shadow-[inset_0_0_0_2px_rgb(255_255_255/0.85),0_10px_24px_-8px_rgb(0_0_0/0.8)]"
                      : "shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] brightness-[0.92] hover:brightness-100",
                  )}
                />
              ))}
            </div>

            {/* Playhead */}
            <div
              ref={playheadRef}
              aria-hidden
              className="pointer-events-none absolute top-0 bottom-0 z-10 -translate-x-1/2"
              style={{ left: `${(START_AT / TOTAL_DURATION) * 100}%` }}
            >
              <svg viewBox="0 0 12 12" className="absolute -top-[2px] left-1/2 size-[11px] -translate-x-1/2 drop-shadow">
                <path d="M2 1h8a1 1 0 0 1 .8 1.6l-4 5.3a1 1 0 0 1-1.6 0l-4-5.3A1 1 0 0 1 2 1Z" fill="white" />
              </svg>
              <span className="absolute top-2 bottom-0 left-1/2 w-[1.5px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_6px_rgb(0_0_0/0.4)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
