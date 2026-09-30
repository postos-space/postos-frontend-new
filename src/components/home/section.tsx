"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/cn"

export function PageContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1400px] px-4 pt-2 pb-16 md:px-8", className)}>{children}</div>
}

const arrowClass =
  "flex size-10 items-center justify-center rounded-xl bg-raised text-fg transition-[background-color,opacity] hover:bg-hover disabled:bg-transparent disabled:text-faint disabled:opacity-60"

/**
 * A titled horizontal rail with prev/next arrows, as in the reference's
 * Workflows / What's New rows. Children are the slides.
 */
export function Rail({
  title,
  subtitle,
  action,
  children,
  className,
  itemClassName,
}: {
  title: string
  subtitle?: string
  action?: { label: string; href: string }
  children: React.ReactNode
  className?: string
  /** Width of each slide, e.g. "w-[85%] md:w-[calc(50%-10px)]". */
  itemClassName: string
}) {
  const track = React.useRef<HTMLDivElement>(null)
  const [edges, setEdges] = React.useState({ start: true, end: false })

  const measure = React.useCallback(() => {
    const node = track.current
    if (!node) return
    setEdges({
      start: node.scrollLeft <= 4,
      end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 4,
    })
  }, [])

  React.useEffect(() => {
    const node = track.current
    if (!node) return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [measure])

  const page = (direction: 1 | -1) => {
    const node = track.current
    if (node) node.scrollBy({ left: direction * node.clientWidth * 0.9, behavior: "smooth" })
  }

  return (
    <section className={cn("mt-12 first:mt-4", className)}>
      <div className="mb-5 flex items-end gap-4">
        <h2 className="text-[26px] leading-none tracking-[0.02em] text-fg md:text-[30px]">{title}</h2>
        {subtitle ? <p className="hidden pb-0.5 text-[15px] tracking-[0.02em] text-muted sm:block">{subtitle}</p> : null}
        <div className="ml-auto flex items-center gap-2">
          {action ? (
            <Link href={action.href} className="mr-3 text-[15px] tracking-[0.02em] text-muted transition-colors hover:text-fg">
              {action.label}
            </Link>
          ) : null}
          <button type="button" aria-label={`Previous ${title}`} disabled={edges.start} onClick={() => page(-1)} className={arrowClass}>
            <ChevronLeftIcon className="size-5" />
          </button>
          <button type="button" aria-label={`Next ${title}`} disabled={edges.end} onClick={() => page(1)} className={arrowClass}>
            <ChevronRightIcon className="size-5" />
          </button>
        </div>
      </div>
      <div ref={track} onScroll={measure} className="rail -mx-4 flex scroll-px-4 gap-5 overflow-x-auto px-4 pb-1 md:-mx-8 md:scroll-px-8 md:px-8">
        {React.Children.map(children, (child) => (
          <div className={cn("shrink-0", itemClassName)}>{child}</div>
        ))}
      </div>
    </section>
  )
}
