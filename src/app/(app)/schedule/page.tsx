"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { useRouter, useSearchParams } from "next/navigation"
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type Modifier,
} from "@dnd-kit/core"
import {
  addDays,
  addMonths,
  addWeeks,
  format,
  formatDistanceToNowStrict,
  isBefore,
  isSameDay,
  isSameWeek,
  parseISO,
  setHours,
  setMinutes,
  startOfDay,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns"
import {
  CalendarRangeIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { usePosts } from "@/api/hooks/use-posts"
import { useScopeContext } from "@/api/scope-context"
import type { PostSummary } from "@/api/types"
import { cn } from "@/lib/cn"
import { scheduleLabel } from "@/lib/format"
import { PLATFORMS } from "@/lib/platforms"
import { canSchedule, canUnschedule, isDraft, isLive, postHeadline, postPlatforms } from "@/lib/posts"
import { BEST_TIMES, combine, nextBestSlot, staggerSlots } from "@/lib/schedule"
import { useNow } from "@/hooks/use-now"
import { ButtonLink } from "@/components/ui/button"
import { Modal } from "@/components/ui/dialog"
import { ErrorState, Skeleton, Spinner } from "@/components/ui/loader"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tip } from "@/components/ui/tooltip"
import { PlatformTile } from "@/components/platform-glyph"
import { PageContainer } from "@/components/home/section"
import { PostCard, StatusBadge } from "@/components/campaign/post-card"
import RubberSegment from "@/components/reactbits/RubberSegment"
import { usePostActions } from "@/components/campaign/use-post-actions"
import { MonthGrid, PostChip } from "@/components/schedule/calendar"
import { PX_PER_HOUR, WeekGrid, hourRange } from "@/components/schedule/week-grid"

type View = "week" | "month" | "queue" | "published"
type Scope = "drafts" | "queued" | "published"

const SCOPES: { id: Scope; label: string }[] = [
  { id: "drafts", label: "Drafts" },
  { id: "queued", label: "Queued" },
  { id: "published", label: "Published" },
]

/**
 * The drag preview is a small chip, but dnd-kit lines its top-left up with the
 * (much larger) card you picked up. Shift it so the cursor sits on the chip's
 * platform icon, wherever on the card you grabbed it.
 */
const pinToCursor: Modifier = ({ activatorEvent, draggingNodeRect, transform }) => {
  if (!activatorEvent || !draggingNodeRect || !("clientX" in activatorEvent)) return transform
  const { clientX, clientY } = activatorEvent as PointerEvent
  return {
    ...transform,
    x: transform.x + (clientX - draggingNodeRect.left) - 20,
    y: transform.y + (clientY - draggingNodeRect.top) - 18,
  }
}

function ScheduleView() {
  const now = useNow()
  const router = useRouter()
  const params = useSearchParams()
  const [view, setView] = React.useState<View>("week")
  const [weekStart, setWeekStart] = React.useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [month, setMonth] = React.useState(() => new Date())
  const [query, setQuery] = React.useState("")
  const [scopes, setScopes] = React.useState<Scope[]>(["drafts", "queued", "published"])
  const [dragId, setDragId] = React.useState<string | null>(null)
  // Where the post would land if dropped now, shown on the drag preview.
  const [dropHint, setDropHint] = React.useState<string | null>(null)
  const [filling, setFilling] = React.useState(false)
  const openId = params.get("post")
  const setOpenId = (id: string | null) => router.replace(id ? `/schedule?post=${id}` : "/schedule", { scroll: false })

  const { user } = useScopeContext()
  const postsQuery = usePosts()
  const actions = usePostActions()
  const posts = React.useMemo(
    () => (postsQuery.data ?? []).filter((post) => post.status !== "CANCELLED"),
    [postsQuery.data],
  )

  // Search + scope apply to everything on the page.
  const visible = React.useMemo(() => {
    const needle = query.trim().toLowerCase()
    return posts.filter((post) => {
      const scope: Scope = isLive(post.status) ? "published" : post.status === "SCHEDULED" ? "queued" : "drafts"
      if (!scopes.includes(scope)) return false
      if (!needle) return true
      const haystack = [
        ...post.variants.map((variant) => `${variant.text} ${variant.accountName}`),
        ...postPlatforms(post).map((platform) => PLATFORMS[platform].name),
      ]
      return haystack.join(" ").toLowerCase().includes(needle)
    })
  }, [posts, query, scopes])

  const queued = visible
    .filter((post) => post.status === "SCHEDULED" && post.scheduledAt)
    .sort((a, b) => (a.scheduledAt! < b.scheduledAt! ? -1 : 1))
  const drafts = visible.filter((post) => isDraft(post.status) && !post.scheduledAt)
  const published = visible
    .filter((post) => isLive(post.status) && post.publishedAt)
    .sort((a, b) => (a.publishedAt! < b.publishedAt! ? 1 : -1))
  // On the calendars a published post sits at the moment it went out.
  const onCalendar = React.useMemo(
    () =>
      visible
        .filter((post) => post.scheduledAt || post.publishedAt)
        .map((post) => (isLive(post.status) && post.publishedAt ? { ...post, scheduledAt: post.publishedAt } : post)),
    [visible],
  )
  const next = queued.find((post) => new Date(post.scheduledAt!).getTime() > now)

  const dragging = dragId ? (posts.find((post) => post.id === dragId) ?? null) : null
  const allQueued = posts.filter((post) => post.status === "SCHEDULED" && post.scheduledAt)
  const awaiting = posts.filter((post) => post.status === "AWAITING_APPROVAL")
  const thisWeek = allQueued.filter((post) => isSameWeek(new Date(post.scheduledAt!), new Date(), { weekStartsOn: 1 }))
  const taken = allQueued.map((post) => post.scheduledAt!)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))

  const autofill = async () => {
    if (!awaiting.length) {
      toast("Nothing is waiting for a slot")
      return
    }
    setFilling(true)
    const slots = staggerSlots(
      awaiting.map((post) => post.id),
      taken,
    )
    const results = await Promise.all(slots.map((slot) => actions.schedule(slot.id, slot.iso, { quiet: true })))
    setFilling(false)
    const done = results.filter(Boolean).length
    if (done) toast.success(`Approved and filled ${done} best-time ${done === 1 ? "slot" : "slots"}`)
  }

  const place = (post: PostSummary, target: Date) => {
    if (!canSchedule(post.status)) {
      toast.error("This post can’t be scheduled", { description: "Only posts awaiting approval or already queued can move." })
      return
    }
    if (isBefore(target, new Date(Date.now() + 60_000))) {
      toast.error("That time has passed", { description: "Drop it later in the day, or on another day." })
      return
    }
    void actions.schedule(post.id, target.toISOString())
  }

  // The latest pointer position while dragging. dnd-kit's droppable rects are
  // measured when the drag starts, so they drift once the planner auto-scrolls;
  // the slot is read from the live layout under this point instead.
  const pointer = React.useRef<{ x: number; y: number } | null>(null)

  /** The week-grid time `offset` px below the top of that day's column, snapped to 15 minutes. */
  const timeInSlot = (dayIso: string, offset: number) => {
    const { start } = hourRange(onCalendar.filter((item) => isSameWeek(new Date(item.scheduledAt!), weekStart, { weekStartsOn: 1 })))
    const minutes = Math.min(23 * 60 + 45, Math.round((start * 60 + (Math.max(0, offset) / PX_PER_HOUR) * 60) / 15) * 15)
    return setMinutes(setHours(startOfDay(parseISO(dayIso)), Math.floor(minutes / 60)), minutes % 60)
  }

  /** Month grid: keep the post's time on the new day, or take the day's first best time. */
  const timeOnDay = (post: PostSummary, dayIso: string) => {
    const date = parseISO(dayIso)
    return post.scheduledAt
      ? combine(date, format(new Date(post.scheduledAt), "HH:mm"))
      : (BEST_TIMES.map((time) => combine(date, time)).find((candidate) => !isBefore(candidate, new Date())) ??
          combine(date, BEST_TIMES[0]))
  }

  /** Where `post` lands if dropped at (x, y) on screen: a time, "tray" to unschedule, or nothing. */
  const targetAt = (post: PostSummary, x: number, y: number): Date | "tray" | null => {
    const zone = document
      .elementsFromPoint(x, y)
      .find((node): node is HTMLElement => node instanceof HTMLElement && !!node.dataset.drop)
    const id = zone?.dataset.drop
    if (!zone || !id) return null
    if (id === "tray") return "tray"
    const slot = /^slot:(\d{4}-\d{2}-\d{2})$/.exec(id)
    if (slot) return timeInSlot(slot[1], y - zone.getBoundingClientRect().top)
    const day = /^day:(\d{4}-\d{2}-\d{2})$/.exec(id)
    return day ? timeOnDay(post, day[1]) : null
  }

  /** Keyboard drags have no pointer: use dnd-kit's own target and the card's top edge. */
  const keyboardTarget = ({ active, over }: DragEndEvent, post: PostSummary): Date | "tray" | null => {
    if (!over) return null
    if (over.id === "tray") return "tray"
    const slot = /^slot:(\d{4}-\d{2}-\d{2})$/.exec(String(over.id))
    if (slot) return timeInSlot(slot[1], (active.rect.current.translated?.top ?? over.rect.top) - over.rect.top)
    const day = /^day:(\d{4}-\d{2}-\d{2})$/.exec(String(over.id))
    return day ? timeOnDay(post, day[1]) : null
  }

  const hintFor = (post: PostSummary, target: Date | "tray" | null) =>
    target === "tray"
      ? canUnschedule(post.status)
        ? "Back to drafts"
        : null
      : target
        ? format(target, "EEE d MMM · HH:mm")
        : null

  // Keep the preview's time in step with the pointer — including while the planner auto-scrolls.
  const latest = React.useRef({ targetAt, hintFor })
  React.useEffect(() => {
    latest.current = { targetAt, hintFor }
  })
  React.useEffect(() => {
    const post = posts.find((item) => item.id === dragId)
    if (!post) return
    const update = () => {
      const at = pointer.current
      if (!at) return
      const hint = latest.current.hintFor(post, latest.current.targetAt(post, at.x, at.y))
      setDropHint((current) => (current === hint ? current : hint))
    }
    const onMove = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY }
      update()
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("scroll", update, true)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("scroll", update, true)
    }
  }, [dragId, posts])

  const onDragStart = ({ active, activatorEvent }: DragStartEvent) => {
    pointer.current = activatorEvent && "clientX" in activatorEvent
      ? { x: (activatorEvent as PointerEvent).clientX, y: (activatorEvent as PointerEvent).clientY }
      : null
    setDragId(String(active.id))
  }

  const endDrag = () => {
    setDragId(null)
    setDropHint(null)
    pointer.current = null
  }

  const onDragEnd = (event: DragEndEvent) => {
    const post = posts.find((item) => item.id === event.active.id)
    const at = pointer.current
    const target = post ? (at ? targetAt(post, at.x, at.y) : keyboardTarget(event, post)) : null
    endDrag()
    if (!post || !target) return
    if (target === "tray") {
      if (canUnschedule(post.status)) actions.unschedule(post.id)
      return
    }
    place(post, target)
  }

  const firstName = (user.name || "there").split(/\s+/)[0]
  const rangeLabel =
    view === "month" ? format(month, "MMMM yyyy") : `${format(weekStart, "MMM d")} – ${format(addDays(weekStart, 6), "MMM d")}`

  const shift = (direction: 1 | -1) => {
    if (view === "month") setMonth((current) => (direction > 0 ? addMonths(current, 1) : subMonths(current, 1)))
    else setWeekStart((current) => (direction > 0 ? addWeeks(current, 1) : subWeeks(current, 1)))
  }
  const goToday = () => {
    setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))
    setMonth(new Date())
    if (view !== "week" && view !== "month") setView("week")
  }

  return (
    <PageContainer className="max-w-[1480px]">
      {/* Search */}
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-pink text-[#151515]">
          <SearchIcon className="size-5" />
        </span>
        <div className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full border border-edge-strong bg-raised/60 pr-2 pl-5">
          <label htmlFor="schedule-search" className="sr-only">
            Search posts
          </label>
          <input
            id="schedule-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-fg-soft"
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-muted hover:text-fg">
              <XIcon className="size-4" />
            </button>
          ) : null}
          <span className="hidden text-[14px] text-fg-soft sm:inline">In:</span>
          <span className="hidden items-center gap-1.5 sm:flex">
            {SCOPES.map((scope) => {
              const on = scopes.includes(scope.id)
              return (
                <button
                  key={scope.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setScopes((current) =>
                      on ? (current.length > 1 ? current.filter((item) => item !== scope.id) : current) : [...current, scope.id],
                    )
                  }
                  className={cn(
                    "h-8 rounded-full border border-dashed px-3.5 text-[13px] transition-colors",
                    on ? "border-fg/40 bg-bg text-fg" : "border-edge-strong text-faint line-through",
                  )}
                >
                  {scope.label}
                </button>
              )
            })}
          </span>
        </div>
      </div>

      {/* Greeting */}
      <div className="mt-9 flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-[34px] leading-[1.05] font-medium tracking-[-0.03em] text-fg md:text-[46px]">
            Stay on schedule, {firstName}
          </h2>
          <p className="mt-2.5 text-[14.5px] text-muted">
            {thisWeek.length} {thisWeek.length === 1 ? "post" : "posts"} queued this week · {awaiting.length} awaiting approval
            {next ? ` · next goes out in ${formatDistanceToNowStrict(new Date(next.scheduledAt!))}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <ButtonLink href="/create" variant="primary" className="h-12 rounded-full px-6 text-[15px]">
            <PlusIcon className="size-4" />
            Add post
          </ButtonLink>
          <Tip label={`Approve and queue drafts awaiting approval at ${BEST_TIMES.join(", ")}`}>
            <button
              type="button"
              aria-label="Auto-fill best times"
              disabled={filling}
              onClick={autofill}
              className="flex size-12 items-center justify-center rounded-full bg-raised text-fg transition-colors hover:bg-hover disabled:opacity-60"
            >
              {filling ? <Spinner className="size-[18px]" /> : <RefreshCwIcon className="size-[18px]" />}
            </button>
          </Tip>
        </div>
      </div>

      {/* Range + views */}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous" onClick={() => shift(-1)} className="flex size-10 items-center justify-center rounded-full text-fg-soft hover:bg-raised">
            <ChevronLeftIcon className="size-4" />
          </button>
          <Popover>
            <PopoverTrigger className="flex h-10 items-center gap-2 rounded-full bg-fg px-4 text-[13.5px] text-bg tabular-nums">
              <CalendarRangeIcon className="size-4" />
              {rangeLabel}
              <ChevronDownIcon className="size-4 opacity-70" />
            </PopoverTrigger>
            <PopoverContent className="w-60 p-1.5">
              {Array.from({ length: 8 }, (_, index) => addWeeks(startOfWeek(new Date(), { weekStartsOn: 1 }), index - 2)).map((week) => (
                <PopoverClose
                  key={week.toISOString()}
                  onClick={() => {
                    setWeekStart(week)
                    setMonth(week)
                    if (view === "queue" || view === "published") setView("week")
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-[13px] text-fg-soft hover:bg-hover hover:text-fg",
                    isSameDay(week, weekStart) && "bg-hover text-fg",
                  )}
                >
                  {format(week, "MMM d")} – {format(addDays(week, 6), "MMM d")}
                  {isSameWeek(week, new Date(), { weekStartsOn: 1 }) ? <span className="text-[11px] text-accent">This week</span> : null}
                </PopoverClose>
              ))}
            </PopoverContent>
          </Popover>
          <button type="button" aria-label="Next" onClick={() => shift(1)} className="flex size-10 items-center justify-center rounded-full text-fg-soft hover:bg-raised">
            <ChevronRightIcon className="size-4" />
          </button>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" onClick={goToday} className="h-9 rounded-full bg-raised px-4 text-[13px] text-fg-soft hover:text-fg">
            Today
          </button>
          <RubberSegment
            aria-label="Schedule view"
            value={view}
            onChange={(next) => setView(next as View)}
            items={[
              { value: "week", label: "Week" },
              { value: "month", label: "Month" },
              { value: "queue", label: `Queue · ${queued.length}` },
              { value: "published", label: "Published" },
            ]}
            trackColor="var(--app-raised)"
            thumbColor="var(--app-fg)"
            textColor="var(--app-fg-soft)"
            activeTextColor="var(--app-bg)"
            radius={18}
            inset={3}
          />
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={onDragStart}
        onDragCancel={endDrag}
        onDragEnd={onDragEnd}
      >
        {postsQuery.isError ? (
          <ErrorState error={postsQuery.error} title="Couldn’t load posts" onRetry={() => postsQuery.refetch()} />
        ) : postsQuery.isPending ? (
          <div className="mt-6 flex flex-col gap-4">
            <Skeleton className="h-[92px] rounded-[22px]" />
            <Skeleton className="h-[520px] rounded-[22px]" />
          </div>
        ) : view === "week" || view === "month" ? (
          <Tray drafts={drafts} onOpen={(post) => setOpenId(post.id)} />
        ) : null}

        <div className={cn("mt-6", postsQuery.isPending || postsQuery.isError ? "hidden" : undefined)}>
          {view === "week" ? (
            <WeekGrid weekStart={weekStart} posts={onCalendar} now={now} nextId={next?.id} onOpen={(post) => setOpenId(post.id)} />
          ) : view === "month" ? (
            <MonthGrid month={month} posts={onCalendar} onOpen={(post) => setOpenId(post.id)} now={now} />
          ) : view === "queue" ? (
            <QueueList posts={queued} taken={taken} onOpen={(post) => setOpenId(post.id)} />
          ) : (
            <PublishedList posts={published} onOpen={(post) => setOpenId(post.id)} />
          )}
        </div>

        {/* In a portal: <main>'s entrance animation leaves a transform that would offset a fixed overlay. */}
        {createPortal(
          <DragOverlay modifiers={[pinToCursor]} dropAnimation={{ duration: 160, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
            {dragging ? (
              <div className="w-56 cursor-grabbing rounded-xl shadow-2xl">
                <PostChip post={dragging} draggable={false} showTime={false} className="bg-card py-2" />
                {dropHint ? (
                  <span className="mt-1 inline-block rounded-md bg-fg px-2 py-0.5 text-[11.5px] font-medium text-bg tabular-nums">
                    {dropHint}
                  </span>
                ) : null}
              </div>
            ) : null}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>

      <Modal open={!!openId} onOpenChange={(next) => !next && setOpenId(null)} bare className="max-w-lg">
        {openId ? (
          <div className="scroll-slim max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <p className="text-[15px] text-fg">Post</p>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpenId(null)}
                className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-fg"
              >
                <XIcon className="size-4" />
              </button>
            </div>
            <div className="px-4 pb-4">
              <PostCard postId={openId} showCampaignLink />
            </div>
          </div>
        ) : null}
      </Modal>
    </PageContainer>
  )
}

export default function SchedulePage() {
  return (
    <React.Suspense>
      <ScheduleView />
    </React.Suspense>
  )
}

/* -------------------------------------------------------------------------- */

/** Unscheduled drafts, draggable onto the calendar; drop a post here to unschedule. */
function Tray({ drafts, onOpen }: { drafts: PostSummary[]; onOpen: (post: PostSummary) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: "tray" })
  const [collapsed, setCollapsed] = React.useState(false)
  return (
    <section
      ref={setNodeRef}
      data-drop="tray"
      className={cn(
        "mt-6 rounded-[22px] border border-dashed p-3 transition-colors",
        isOver ? "border-accent/50 bg-accent-soft" : "border-edge-strong",
      )}
    >
      <div className="flex items-center gap-2 px-1">
        <p className="text-[14px] text-fg">Waiting for a slot</p>
        <span className="rounded-full bg-raised px-2 text-[12px] leading-5 text-muted tabular-nums">{drafts.length}</span>
        <p className="hidden text-[12.5px] text-muted sm:block">Drag onto a day and time — or here to unschedule</p>
        <button type="button" onClick={() => setCollapsed((value) => !value)} className="ml-auto text-[12.5px] text-muted hover:text-fg">
          {collapsed ? "Show" : "Hide"}
        </button>
      </div>
      {!collapsed ? (
        drafts.length ? (
          <div className="rail mt-3 flex gap-2.5 overflow-x-auto pb-1">
            {drafts.map((post) => (
              <TrayCard key={post.id} post={post} onOpen={onOpen} />
            ))}
          </div>
        ) : (
          <p className="mt-2 px-1 text-[12.5px] text-faint">Every draft has a slot.</p>
        )
      ) : null}
    </section>
  )
}

function TrayCard({ post, onOpen }: { post: PostSummary; onOpen: (post: PostSummary) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: post.id, disabled: !canSchedule(post.status) })
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...attributes}
      {...listeners}
      onClick={() => onOpen(post)}
      className={cn(
        "flex w-[250px] shrink-0 cursor-grab items-start gap-2.5 rounded-2xl bg-card p-3 text-left transition-[opacity,transform] hover:-translate-y-0.5 active:cursor-grabbing",
        isDragging && "opacity-30",
      )}
    >
      <PlatformTile platform={postPlatforms(post)[0] ?? "linkedin"} className="size-7 rounded-full" glyphClassName="size-3.5" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[13px] leading-snug text-fg">{postHeadline(post, 90)}</span>
        <span className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted">
          {postPlatforms(post)
            .map((platform) => PLATFORMS[platform].name)
            .join(" · ")}
          <StatusBadge status={post.status} />
        </span>
      </span>
    </button>
  )
}

function QueueList({
  posts,
  taken,
  onOpen,
}: {
  posts: PostSummary[]
  taken: string[]
  onOpen: (post: PostSummary) => void
}) {
  const actions = usePostActions()
  if (!posts.length) {
    return (
      <div className="rounded-[22px] border border-dashed border-edge-strong px-6 py-14 text-center">
        <p className="text-[15px] text-fg">Nothing queued</p>
        <p className="mt-1 text-[13px] text-muted">Your next best slot is {format(nextBestSlot(taken), "EEE d MMM · HH:mm")}.</p>
      </div>
    )
  }
  const days: { day: Date; items: PostSummary[] }[] = []
  for (const post of posts) {
    const day = startOfDay(new Date(post.scheduledAt!))
    const bucket = days.find((item) => isSameDay(item.day, day))
    if (bucket) bucket.items.push(post)
    else days.push({ day, items: [post] })
  }
  return (
    <div className="flex flex-col gap-7">
      {days.map(({ day, items }) => (
        <section key={day.toISOString()}>
          <h3 className="mb-3 text-[15px] text-fg">{scheduleLabel(day.toISOString()).split(" · ")[0]}</h3>
          <ul className="flex flex-col gap-2">
            {items.map((post) => (
              <li key={post.id} className="flex items-center gap-3 rounded-2xl bg-card p-3 pr-2">
                <span className="w-14 shrink-0 text-center text-[15px] text-fg tabular-nums">{format(new Date(post.scheduledAt!), "HH:mm")}</span>
                <PlatformTile platform={postPlatforms(post)[0] ?? "linkedin"} className="size-9 rounded-full" glyphClassName="size-4" />
                <button type="button" onClick={() => onOpen(post)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[14px] text-fg">{postHeadline(post)}</span>
                  <span className="block text-[12.5px] text-muted">
                    {postPlatforms(post)
                      .map((platform) => PLATFORMS[platform].name)
                      .join(" · ")}
                  </span>
                </button>
                <StatusBadge status={post.status} />
                <button
                  type="button"
                  disabled={actions.pending.unschedule === post.id}
                  onClick={() => actions.unschedule(post.id)}
                  className="rounded-full px-3 py-1.5 text-[12.5px] text-muted hover:bg-hover hover:text-fg disabled:opacity-50"
                >
                  {actions.pending.unschedule === post.id ? "Unscheduling…" : "Unschedule"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function PublishedList({ posts, onOpen }: { posts: PostSummary[]; onOpen: (post: PostSummary) => void }) {
  if (!posts.length) {
    return (
      <div className="rounded-[22px] border border-dashed border-edge-strong px-6 py-14 text-center">
        <p className="text-[15px] text-fg">Nothing published yet</p>
        <p className="mt-1 text-[13px] text-muted">Approve a draft with “Post now” and it lands here.</p>
      </div>
    )
  }
  return (
    <ul className="flex flex-col gap-2">
      {posts.map((post) => (
        <li key={post.id}>
          <button
            type="button"
            onClick={() => onOpen(post)}
            className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left transition-colors hover:bg-hover"
          >
            <PlatformTile platform={postPlatforms(post)[0] ?? "linkedin"} className="size-9 rounded-full" glyphClassName="size-4" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] text-fg">{postHeadline(post)}</span>
              <span className="block text-[12.5px] text-muted">
                {postPlatforms(post)
                  .map((platform) => PLATFORMS[platform].name)
                  .join(" · ")}{" "}
                · {scheduleLabel(post.publishedAt!)}
              </span>
            </span>
            <StatusBadge status={post.status} />
          </button>
        </li>
      ))}
    </ul>
  )
}
