"use client"

import * as React from "react"
import {
  addDays,
  addMinutes,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns"
import { ChevronLeftIcon, ChevronRightIcon, SparklesIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { BEST_TIMES, combine, nextBestSlot } from "@/lib/schedule"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"

/**
 * Pick a day and time for a post. Suggests the default best times for the
 * chosen day and jumps to the next free best slot in one click.
 */
export function SchedulePicker({
  value,
  onPick,
  children,
  triggerClassName,
  disabled,
  align = "end",
  taken = [],
}: {
  value: string | null
  onPick: (iso: string) => void
  children: React.ReactNode
  triggerClassName?: string
  disabled?: boolean
  align?: "start" | "center" | "end"
  /** ISO times already booked, skipped by "Next best slot". */
  taken?: string[]
}) {
  const [open, setOpen] = React.useState(false)
  const [day, setDay] = React.useState(() => new Date())
  const [month, setMonth] = React.useState(() => new Date())
  const [time, setTime] = React.useState("09:00")

  const seed = () => {
    const initial = value ? new Date(value) : nextBestSlot(taken)
    setDay(initial)
    setMonth(initial)
    setTime(format(initial, "HH:mm"))
  }

  const times = BEST_TIMES
  const today = startOfDay(new Date())
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  })
  const chosen = combine(day, time)
  // The API needs at least a minute of lead time.
  const inPast = isBefore(chosen, addMinutes(new Date(), 1))

  const confirm = (date: Date) => {
    onPick(date.toISOString())
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) seed()
        setOpen(next)
      }}
    >
      <PopoverTrigger disabled={disabled} className={triggerClassName}>
        {children}
      </PopoverTrigger>
      <PopoverContent align={align} side="top" className="w-[296px] p-3">
        <button
          type="button"
          onClick={() => confirm(nextBestSlot(taken))}
          className="mb-3 flex w-full items-center gap-2.5 rounded-xl border border-accent/30 bg-accent-soft px-3 py-2.5 text-left transition-colors hover:border-accent/50"
        >
          <SparklesIcon className="size-4 text-accent" />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] text-fg">Next best slot</span>
            <span className="block text-[12px] text-muted">
              {format(nextBestSlot(taken), "EEE d MMM · HH:mm")}
            </span>
          </span>
        </button>

        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-[13px] text-fg">{format(month, "MMMM yyyy")}</span>
          <span className="flex gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setMonth((current) => subMonths(current, 1))}
              className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-fg"
            >
              <ChevronLeftIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonth((current) => addMonths(current, 1))}
              className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-fg"
            >
              <ChevronRightIcon className="size-4" />
            </button>
          </span>
        </div>

        <div className="grid grid-cols-7 gap-0.5 text-center">
          {["M", "T", "W", "T", "F", "S", "S"].map((label, index) => (
            <span key={index} className="pb-1 text-[11px] text-faint">
              {label}
            </span>
          ))}
          {days.map((date) => {
            const past = isBefore(date, today)
            const selected = isSameDay(date, day)
            return (
              <button
                key={date.toISOString()}
                type="button"
                disabled={past}
                onClick={() => setDay(date)}
                className={cn(
                  "flex h-8 items-center justify-center rounded-lg text-[12.5px] tabular-nums transition-colors disabled:opacity-25",
                  selected
                    ? "bg-fg text-bg"
                    : isSameDay(date, today)
                      ? "text-accent hover:bg-hover"
                      : isSameMonth(date, month)
                        ? "text-fg-soft hover:bg-hover"
                        : "text-faint hover:bg-hover",
                )}
              >
                {format(date, "d")}
              </button>
            )
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-edge pt-3">
          {times.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setTime(slot)}
              className={cn(
                "h-7 rounded-full border px-2.5 text-[12px] tabular-nums transition-colors",
                slot === time ? "border-fg/60 text-fg" : "border-edge text-muted hover:text-fg-soft",
              )}
            >
              {slot}
            </button>
          ))}
          <label className="sr-only" htmlFor="schedule-time">
            Time
          </label>
          <input
            id="schedule-time"
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="ml-auto h-7 rounded-lg border border-edge bg-panel px-2 text-[12px] text-fg tabular-nums outline-none focus:border-accent/60"
          />
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={inPast}
          onClick={() => confirm(chosen)}
          className="mt-3 w-full"
        >
          {inPast ? "Pick a time in the future" : `Schedule for ${format(chosen, "EEE d MMM · HH:mm")}`}
        </Button>
        {/* Keeps the next-day shortcut discoverable when today's slots are gone. */}
        {inPast ? (
          <button
            type="button"
            onClick={() => setDay(addDays(day, 1))}
            className="mt-1.5 w-full text-center text-[12px] text-muted hover:text-fg"
          >
            Try tomorrow
          </button>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
