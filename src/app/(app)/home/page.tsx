"use client"

import * as React from "react"
import Link from "next/link"
import { isThisWeek } from "date-fns"
import { ArrowUpRightIcon, CalendarClockIcon } from "lucide-react"

import { useMediaLibrary, useMediaPreviewUrl } from "@/api/hooks/use-media"
import { usePosts } from "@/api/hooks/use-posts"
import { useSocialAccounts } from "@/api/hooks/use-social-accounts"
import { useScopeContext } from "@/api/scope-context"
import type { Media, PostSummary } from "@/api/types"
import { makeArt } from "@/lib/art"
import { scheduleLabel } from "@/lib/format"
import { PLATFORMS, platformId } from "@/lib/platforms"
import { isDraft, isLive, postHeadline, postPlatforms } from "@/lib/posts"
import { useNow } from "@/hooks/use-now"
import { ButtonLink } from "@/components/ui/button"
import { ErrorState, Skeleton } from "@/components/ui/loader"
import { PlatformTile } from "@/components/platform-glyph"
import { Visual } from "@/components/visual"
import { PageContainer, Rail } from "@/components/home/section"
import { StatusBadge } from "@/components/campaign/post-card"
import SpotlightCard from "@/components/reactbits/SpotlightCard"
import ShinyText from "@/components/reactbits/ShinyText"
import GlareHover from "@/components/reactbits/GlareHover"
import CountUp from "@/components/reactbits/CountUp"

/** Starting briefs; each opens the composer with the prompt filled in. */
const PLAYBOOKS = [
  {
    title: "Launch announcement",
    badge: "Popular",
    body: "Turn a release into one native post per channel",
    prompt: "Draft a launch announcement for our newest feature for LinkedIn and X",
    art: makeArt("It's live", 4),
  },
  {
    title: "Customer proof",
    badge: "New",
    body: "Turn a customer result into a specific, credible story",
    prompt: "Turn a customer result — 38% faster onboarding — into a post with real specifics",
    art: makeArt("38% faster", 7),
  },
  {
    title: "Contrarian take",
    body: "Argue against a common practice — and invite the reply",
    prompt: "Write a contrarian thought-leadership post about why dashboards keep failing teams",
    art: makeArt("Unpopular opinion", 1),
  },
  {
    title: "Schedule ahead",
    body: "Draft now and let the agent propose the best time",
    prompt: "Write a post about what we shipped this week and schedule it at the best time",
    art: makeArt("Mon — Fri", 3),
  },
  {
    title: "Hiring post",
    body: "Pitch the problem the role owns, not the perks list",
    prompt: "Draft a hiring post for a founding product designer",
    art: makeArt("We're hiring", 5),
  },
  {
    title: "Promo with a deadline",
    body: "One offer, one date, and a clear call to action",
    prompt: "Announce 30% off annual plans until Friday",
    art: makeArt("30% off", 6),
  },
]

export default function HomePage() {
  const { client } = useScopeContext()
  const posts = usePosts()
  const accounts = useSocialAccounts()
  const media = useMediaLibrary()
  const now = useNow()

  const all = React.useMemo(() => posts.data ?? [], [posts.data])
  const scheduled = React.useMemo(
    () =>
      all
        .filter((post) => post.status === "SCHEDULED" && post.scheduledAt)
        .sort((a, b) => (a.scheduledAt! < b.scheduledAt! ? -1 : 1)),
    [all],
  )
  const recent = React.useMemo(
    () =>
      all
        .filter((post) => isDraft(post.status))
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
        .slice(0, 9),
    [all],
  )
  const awaiting = all.filter((post) => post.status === "AWAITING_APPROVAL").length
  const publishedThisWeek = all.filter(
    (post) => isLive(post.status) && post.publishedAt && isThisWeek(new Date(post.publishedAt), { weekStartsOn: 1 }),
  ).length
  const connected = (accounts.data ?? []).filter((account) => account.status === "ACTIVE")
  const connectedPlatforms = [...new Set(connected.map((account) => platformId(account.platform)))]
  const images = (media.data ?? []).filter((item) => item.status === "READY").slice(0, 10)

  const next = scheduled.find((post) => new Date(post.scheduledAt!).getTime() > now) ?? scheduled[0]
  const brandLabel = client.name.split(" ")[0] || "Brand"

  return (
    <PageContainer>
      <Rail title="Playbooks" itemClassName="w-[88%] md:w-[calc(50%-10px)] xl:w-[calc(40%-12px)]">
        {PLAYBOOKS.map((playbook) => (
          <Link
            key={playbook.title}
            href={`/create?prompt=${encodeURIComponent(playbook.prompt)}`}
            className="group flex h-[156px] overflow-hidden rounded-[20px] border border-edge bg-card transition-colors hover:border-edge-strong focus-visible:outline-2 focus-visible:outline-accent"
          >
            <div className="flex w-[38%] shrink-0 items-center justify-center bg-raised">
              <div className="h-[128px] overflow-hidden rounded-[12px] shadow-[0_12px_30px_-10px_rgb(0_0_0/0.8)] transition-transform duration-500 group-hover:scale-[1.04]">
                <Visual art={playbook.art} ratio="9:16" label={brandLabel} className="h-full" />
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center px-5">
              {playbook.badge ? (
                <span className="mb-2 w-fit rounded-md bg-hover px-2 py-0.5 text-[11px] tracking-[0.08em] uppercase">
                  <ShinyText text={playbook.badge} speed={3} color="#8c8c8c" shineColor="#ffffff" />
                </span>
              ) : null}
              <p className="truncate text-[19px] tracking-[0.02em] text-fg">{playbook.title}</p>
              <p className="mt-1.5 line-clamp-2 text-[14.5px] leading-snug tracking-[0.02em] text-muted">{playbook.body}</p>
            </div>
          </Link>
        ))}
      </Rail>

      {/* This week */}
      <section className="mt-12">
        <div className="mb-5 flex items-end gap-4">
          <h2 className="text-[26px] leading-none tracking-[0.02em] text-fg md:text-[30px]">This week</h2>
          <Link href="/schedule" className="ml-auto text-[15px] tracking-[0.02em] text-muted transition-colors hover:text-fg">
            Open schedule
          </Link>
        </div>
        {posts.isError ? (
          <ErrorState error={posts.error} title="Couldn’t load posts" onRetry={() => posts.refetch()} />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
            {posts.isPending ? <Skeleton className="min-h-[320px] rounded-[26px]" /> : <NextUp post={next} />}
            <SpotlightCard
              spotlightColor="rgba(141, 128, 255, 0.12)"
              className="flex flex-col rounded-[26px] border border-edge bg-card p-6"
            >
              <p className="relative text-[15px] tracking-[0.02em] text-muted">{client.name}</p>
              <div className="relative mt-5 grid flex-1 grid-cols-2 gap-x-6 gap-y-7">
                <Stat label="Queued" value={scheduled.length} href="/schedule" loading={posts.isPending} />
                <Stat label="Awaiting approval" value={awaiting} href="/schedule" loading={posts.isPending} />
                <Stat label="Published this week" value={publishedThisWeek} href="/schedule" loading={posts.isPending} />
                <Stat label="Channels live" value={connected.length} href="/connections" loading={accounts.isPending} />
              </div>
              <div className="relative mt-6 flex items-center gap-2 border-t border-edge pt-4">
                <span className="flex -space-x-1">
                  {connectedPlatforms.map((platform) => (
                    <PlatformTile key={platform} platform={platform} className="size-6 rounded-md ring-2 ring-card" glyphClassName="size-3" />
                  ))}
                </span>
                <span className="text-[13px] text-muted">
                  {accounts.isPending
                    ? "Checking channels…"
                    : connected.length
                      ? `${connected.length} ${connected.length === 1 ? "account" : "accounts"} connected`
                      : "No channels connected"}
                </span>
                <Link href="/connections" className="ml-auto text-[13px] text-fg-soft hover:text-fg">
                  Manage
                </Link>
              </div>
            </SpotlightCard>
          </div>
        )}
      </section>

      {posts.isPending ? (
        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-[220px] rounded-[28px]" />
          ))}
        </div>
      ) : recent.length ? (
        <Rail
          title="Recent drafts"
          action={{ label: "Explore more", href: "/schedule" }}
          itemClassName="w-[88%] md:w-[calc(50%-10px)] xl:w-[calc(33.333%-14px)]"
        >
          {recent.map((post) => (
            <DraftTile key={post.id} post={post} />
          ))}
        </Rail>
      ) : null}

      {images.length ? (
        <Rail
          title="Latest images"
          subtitle="From your media library"
          action={{ label: "Explore more", href: "/assets" }}
          itemClassName="w-[62%] sm:w-[calc(33.333%-14px)] lg:w-[calc(25%-15px)]"
        >
          {images.map((item) => (
            <ImageTile key={item.id} media={item} />
          ))}
        </Rail>
      ) : null}
    </PageContainer>
  )
}

function Stat({ label, value, href, loading }: { label: string; value: number; href: string; loading?: boolean }) {
  return (
    <Link href={href} className="group">
      {loading ? (
        <Skeleton className="h-10 w-14 rounded-lg" />
      ) : (
        <span className="block text-[40px] leading-none tracking-[-0.02em] text-fg tabular-nums">
          <CountUp to={value} duration={1.2} />
        </span>
      )}
      <span className="mt-2 flex items-center gap-1 text-[13px] text-muted group-hover:text-fg-soft">
        {label}
        <ArrowUpRightIcon className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
      </span>
    </Link>
  )
}

function NextUp({ post }: { post?: PostSummary }) {
  if (!post) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-[26px] border border-dashed border-edge-strong p-8 text-center">
        <CalendarClockIcon className="size-7 text-faint" />
        <p className="text-[17px] text-fg">Nothing queued yet</p>
        <p className="max-w-xs text-[13.5px] text-muted">Approve a draft for a time and the next one shows up here.</p>
        <ButtonLink href="/schedule" variant="primary" size="sm" className="mt-1">
          Open schedule
        </ButtonLink>
      </div>
    )
  }
  const platforms = postPlatforms(post)
  const color = PLATFORMS[platforms[0] ?? "linkedin"].color
  return (
    <Link
      href={`/schedule?post=${post.id}`}
      className="group relative block min-h-[320px] overflow-hidden rounded-[26px] border border-edge focus-visible:outline-2 focus-visible:outline-accent"
    >
      <div
        className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]"
        style={{ background: `radial-gradient(120% 120% at 15% 10%, ${color}, #0c0c0c 70%)` }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      <span className="absolute top-5 left-5 flex items-center gap-2 rounded-full bg-black/55 py-1 pr-3 pl-1 text-[12.5px] text-white backdrop-blur">
        <span className="flex -space-x-1">
          {platforms.map((platform) => (
            <PlatformTile key={platform} platform={platform} className="size-6 rounded-full" glyphClassName="size-3" />
          ))}
        </span>
        Up next · {scheduleLabel(post.scheduledAt!)}
      </span>
      <div className="absolute inset-x-6 bottom-6">
        <p className="line-clamp-2 text-[24px] leading-tight tracking-[0.01em] text-white">{postHeadline(post, 110)}</p>
        <p className="mt-2 text-[14.5px] tracking-[0.02em] text-white/65">
          {platforms.map((platform) => PLATFORMS[platform].name).join(" · ")}
        </p>
      </div>
    </Link>
  )
}

function DraftTile({ post }: { post: PostSummary }) {
  const platforms = postPlatforms(post)
  const lead = platforms[0] ?? "linkedin"
  return (
    <Link
      href={`/schedule?post=${post.id}`}
      className="group flex h-[220px] gap-4 rounded-[28px] border border-edge bg-card p-4 pl-6 transition-colors hover:border-edge-strong focus-visible:outline-2 focus-visible:outline-accent"
    >
      <div className="flex min-w-0 flex-1 flex-col py-3">
        <p className="line-clamp-3 text-[16px] leading-snug tracking-[0.02em] text-fg">{postHeadline(post, 120)}</p>
        <p className="mt-2 text-[14px] tracking-[0.02em] text-muted">{platforms.map((platform) => PLATFORMS[platform].name).join(" · ")}</p>
        <span className="mt-auto">
          <StatusBadge status={post.status} />
        </span>
      </div>
      <div
        className="relative flex aspect-square h-full shrink-0 items-center justify-center overflow-hidden rounded-[22px] shadow-[0_18px_40px_-16px_rgb(0_0_0/0.9)] transition-transform duration-500 group-hover:scale-[1.03]"
        style={{ background: `radial-gradient(120% 120% at 20% 10%, ${PLATFORMS[lead].color}, #0c0c0c 70%)` }}
      >
        <PlatformTile platform={lead} className="size-14 rounded-2xl" glyphClassName="size-7" />
      </div>
    </Link>
  )
}

function ImageTile({ media }: { media: Media }) {
  const preview = useMediaPreviewUrl(media)
  return (
    <Link href={`/assets?open=${media.id}`} className="block focus-visible:outline-2 focus-visible:outline-accent">
      <GlareHover
        width="100%"
        height="auto"
        background="transparent"
        borderRadius="24px"
        borderColor="rgba(255,255,255,0.07)"
        glareOpacity={0.25}
        glareSize={220}
        className="aspect-[3/4]"
      >
        {preview.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- presigned storage URL
          <img src={preview.url} alt={media.originalFilename ?? ""} className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0 animate-pulse bg-raised" />
        )}
      </GlareHover>
    </Link>
  )
}
