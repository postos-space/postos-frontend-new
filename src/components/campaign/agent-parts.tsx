"use client"

import * as React from "react"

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
    <div className="animate-rise-in">
      <ThoughtLine
        working
        label="Thinking…"
        steps={PHASES.slice(0, shown)}
        glyph="sparkle"
        color="var(--app-fg-soft)"
        glyphColor="var(--app-accent)"
        fontSize={15}
        collapsible
        showTimer
      />
    </div>
  )
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/g).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-medium text-fg">
            {part.slice(2, -2)}
          </strong>
        ) : part.startsWith("`") && part.endsWith("`") ? (
          <code key={i} className="rounded bg-hover px-1 py-0.5 font-mono text-[12.5px] text-fg">
            {part.slice(1, -1)}
          </code>
        ) : part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <em key={i}>{part.slice(1, -1)}</em>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  )
}

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/

/** Just enough markdown for the agent's replies: paragraphs, lists, **bold**, *italic*, `code`. */
export function Markdown({ content }: { content: string }) {
  return (
    <div className="flex flex-col gap-3 text-[14.5px] leading-relaxed text-fg-soft">
      {content.split(/\n{2,}/).map((block, index) => {
        const lines = block.split("\n").filter((line) => line.trim())
        if (lines.length && lines.every((line) => BULLET.test(line))) {
          const ordered = /^\s*\d/.test(lines[0])
          const List = ordered ? "ol" : "ul"
          return (
            <List key={index} className={cn("flex flex-col gap-1 pl-5", ordered ? "list-decimal" : "list-disc")}>
              {lines.map((line, i) => (
                <li key={i}>
                  <Inline text={line.replace(BULLET, "")} />
                </li>
              ))}
            </List>
          )
        }
        return (
          <p key={index} className="whitespace-pre-line">
            <Inline text={block.replace(/^#+\s*/gm, "")} />
          </p>
        )
      })}
    </div>
  )
}
