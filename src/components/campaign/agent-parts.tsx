"use client"

import * as React from "react"
import { motion, useReducedMotion, type Variants } from "motion/react"

import { cn } from "@/lib/cn"
import ThoughtLine from "@/components/reactbits/ThoughtLine"

const PHASES = [
  "Reading the brief",
  "Checking connected accounts",
  "Looking at the brand and schedule",
  "Drafting for each channel",
  "Checking platform rules",
]

/** Shown while the agent works on a message; the API replies in one go, so the trace paces itself. */
export function AgentThinking() {
  const [shown, setShown] = React.useState(1)
  React.useEffect(() => {
    const timer = window.setInterval(() => setShown((value) => Math.min(value + 1, PHASES.length)), 3500)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="pt-1">
      <ThoughtLine
        working
        label="Thinking…"
        steps={PHASES.slice(0, shown)}
        glyph="sparkle"
        color="var(--app-fg-soft)"
        glyphColor="var(--app-accent)"
        fontSize={14.5}
        collapsible
        showTimer
      />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Markdown                                                                   */
/* -------------------------------------------------------------------------- */

const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)]+)/g

function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(INLINE).map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={i} className="font-medium text-fg">
              {part.slice(2, -2)}
            </strong>
          )
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <code key={i} className="rounded-md bg-hover px-1.5 py-0.5 font-mono text-[0.86em] text-fg">
              {part.slice(1, -1)}
            </code>
          )
        }
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
        // Replies are model output: only web links are clickable, anything else stays text.
        if (link && !/^https?:\/\//i.test(link[2])) return <React.Fragment key={i}>{link[1]}</React.Fragment>
        if (link || /^https?:\/\//.test(part)) {
          const href = link ? link[2] : part
          return (
            <a
              key={i}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg underline decoration-fg/30 underline-offset-[3px] transition-colors hover:decoration-fg"
            >
              {link ? link[1] : part.replace(/^https?:\/\//, "")}
            </a>
          )
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>
        return <React.Fragment key={i}>{part}</React.Fragment>
      })}
    </>
  )
}

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/

type Block =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }

function parse(content: string): Block[] {
  const blocks: Block[] = []
  for (const chunk of content.split(/\n{2,}/)) {
    const lines = chunk.split("\n").filter((line) => line.trim())
    if (!lines.length) continue
    if (lines.length === 1 && /^#{1,4}\s/.test(lines[0])) {
      blocks.push({ kind: "h", text: lines[0].replace(/^#+\s*/, "") })
    } else if (lines.every((line) => BULLET.test(line))) {
      blocks.push({ kind: "list", ordered: /^\s*\d/.test(lines[0]), items: lines.map((line) => line.replace(BULLET, "")) })
    } else {
      blocks.push({ kind: "p", text: lines.join("\n").replace(/^#+\s*/gm, "") })
    }
  }
  return blocks
}

const container: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.06 } } }
const block: Variants = {
  hidden: { opacity: 0, y: 6, filter: "blur(2px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] } },
}

/**
 * The agent's replies: paragraphs, headings, lists, **bold**, *italic*,
 * `code` and links, at a comfortable reading measure. `reveal` eases a
 * just-arrived reply in a block at a time.
 */
export function Markdown({ content, reveal = false }: { content: string; reveal?: boolean }) {
  const reduce = useReducedMotion()
  const animate = reveal && !reduce
  const Block = animate ? motion.div : "div"

  return (
    <motion.div
      variants={animate ? container : undefined}
      initial={animate ? "hidden" : false}
      animate={animate ? "shown" : undefined}
      className="flex max-w-[68ch] flex-col gap-3 text-[15px] leading-[1.7] text-fg-soft"
    >
      {parse(content).map((item, index) => (
        <Block key={index} {...(animate ? { variants: block } : {})}>
          {item.kind === "h" ? (
            <h3 className="pt-1 text-[15px] font-medium text-fg">
              <Inline text={item.text} />
            </h3>
          ) : item.kind === "list" ? (
            <List ordered={item.ordered} items={item.items} />
          ) : (
            <p className="whitespace-pre-line">
              <Inline text={item.text} />
            </p>
          )}
        </Block>
      ))}
    </motion.div>
  )
}

function List({ ordered, items }: { ordered: boolean; items: string[] }) {
  const Tag = ordered ? "ol" : "ul"
  return (
    <Tag className={cn("flex flex-col gap-1.5 pl-5 marker:text-accent", ordered ? "list-decimal" : "list-disc")}>
      {items.map((item, i) => (
        <li key={i} className="pl-1">
          <Inline text={item} />
        </li>
      ))}
    </Tag>
  )
}
