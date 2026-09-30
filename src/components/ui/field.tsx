import * as React from "react"

import { cn } from "@/lib/cn"

export const inputClass =
  "w-full rounded-xl border border-edge bg-panel px-3.5 text-[14px] text-fg outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint hover:border-edge-strong focus:border-accent/60 focus:shadow-[0_0_0_3px_rgb(141_128_255/0.15)]"

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(inputClass, "h-10", className)} {...props} />
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(inputClass, "resize-y py-2.5 leading-relaxed", className)} {...props} />
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-[13px] text-fg-soft">
        {label}
        {hint ? <span className="ml-2 text-[12px] text-faint">{hint}</span> : null}
      </label>
      {children}
    </div>
  )
}

/** Toggleable chip list, used for tone, goals and best times. */
export function ChipSelect({
  options,
  value,
  onChange,
  max,
}: {
  options: string[]
  value: string[]
  onChange: (next: string[]) => void
  max?: number
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = value.includes(option)
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => {
              if (active) onChange(value.filter((item) => item !== option))
              else if (max && value.length >= max) onChange([...value.slice(1), option])
              else onChange([...value, option])
            }}
            className={cn(
              "h-8 rounded-full border px-3.5 text-[13px] transition-colors duration-150",
              active
                ? "border-accent/50 bg-accent-soft text-fg"
                : "border-edge text-muted hover:border-edge-strong hover:text-fg-soft",
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}

/** Free-text tag list: type and press Enter to add. */
export function TagInput({
  value,
  onChange,
  placeholder,
  id,
}: {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  id?: string
}) {
  const [draft, setDraft] = React.useState("")
  const add = () => {
    const next = draft.trim()
    if (next && !value.includes(next)) onChange([...value, next])
    setDraft("")
  }
  return (
    <div className={cn(inputClass, "flex min-h-10 flex-wrap items-center gap-1.5 px-2 py-1.5")}>
      {value.map((tag) => (
        <span key={tag} className="flex items-center gap-1 rounded-lg bg-hover py-1 pr-1 pl-2.5 text-[12.5px] text-fg-soft">
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            onClick={() => onChange(value.filter((item) => item !== tag))}
            className="flex size-5 items-center justify-center rounded-md text-muted hover:bg-edge-strong hover:text-fg"
          >
            ×
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault()
            add()
          } else if (event.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1))
          }
        }}
        onBlur={add}
        placeholder={value.length ? "" : placeholder}
        className="h-7 min-w-24 flex-1 bg-transparent px-1.5 text-[14px] text-fg outline-none placeholder:text-faint"
      />
    </div>
  )
}
