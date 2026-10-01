"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  Link2Icon,
  LogOutIcon,
  PaletteIcon,
  PlusIcon,
  SettingsIcon,
} from "lucide-react"
import { toast } from "sonner"

import { useLogout } from "@/api/hooks/use-auth"
import { useConversations } from "@/api/hooks/use-conversations"
import { usePosts } from "@/api/hooks/use-posts"
import { useSocialAccounts } from "@/api/hooks/use-social-accounts"
import { useScopeContext } from "@/api/scope-context"
import { cn } from "@/lib/cn"
import { initials, pluralize } from "@/lib/format"
import { platformId } from "@/lib/platforms"
import { useStore } from "@/lib/store"
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu"
import { Tip } from "@/components/ui/tooltip"
import { PlatformTile } from "@/components/platform-glyph"
import { NAV_SECTIONS, isActive, type NavItem } from "./nav"

export function Sidebar({ onNavigate, forceExpanded }: { onNavigate?: () => void; forceExpanded?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const storeCollapsed = useStore((state) => state.sidebarCollapsed)
  const collapsed = forceExpanded ? false : storeCollapsed
  const setCollapsed = useStore((state) => state.setSidebarCollapsed)
  const setScope = useStore((state) => state.setScope)
  const { user, workspace, client, clients } = useScopeContext()
  const conversations = useConversations()
  const posts = usePosts()
  const accounts = useSocialAccounts()
  const logout = useLogout()

  const connected = (accounts.data ?? []).filter((account) => account.status === "ACTIVE")
  const connectedPlatforms = [...new Set(connected.map((account) => platformId(account.platform)))]
  const counts = {
    scheduled: posts.data?.filter((post) => post.status === "SCHEDULED").length ?? 0,
    campaigns: conversations.data?.length ?? 0,
    connected: connected.length,
  }
  // Conversations come back most recently updated first.
  const recent = conversations.data?.slice(0, 4) ?? []
  const otherBrands = clients.filter((item) => item.id !== client.id && !item.archivedAt)

  const signOut = () =>
    logout.mutate(undefined, {
      onSettled: () => router.replace("/login"),
    })

  const onItem = (item: NavItem, event: React.MouseEvent) => {
    if (item.href === "#support") {
      event.preventDefault()
      toast("Support isn’t available yet", {
        description: "The help centre and live chat are on the way.",
      })
    }
    onNavigate?.()
  }

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col bg-panel transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
        collapsed ? "w-[68px]" : "w-[244px]",
      )}
    >
      {/* Logo */}
      <div className={cn("flex h-[72px] shrink-0 items-center", collapsed ? "justify-center" : "justify-between pr-3 pl-6")}>
        <Link href="/home" onClick={onNavigate} aria-label="PostOS home" className="flex items-center">
          {collapsed ? (
            <Image src="/short-logo.png" alt="PostOS" width={564} height={564} className="size-8" priority />
          ) : (
            <>
              <Image src="/postos-logo-dark.png" alt="PostOS" width={907} height={261} className="h-[26px] w-auto light:hidden" priority />
              <Image src="/postos-logo.png" alt="PostOS" width={907} height={261} className="hidden h-[26px] w-auto light:block" priority />
            </>
          )}
        </Link>
        {!collapsed && !forceExpanded ? (
          <Tip label="Collapse sidebar" side="right">
            <button
              type="button"
              aria-label="Collapse sidebar"
              onClick={() => setCollapsed(true)}
              className="flex size-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-hover hover:text-fg"
            >
              <ChevronsLeftIcon className="size-4" />
            </button>
          </Tip>
        ) : null}
      </div>

      {collapsed ? (
        <div className="flex justify-center pb-2">
          <Tip label="Expand sidebar" side="right">
            <button
              type="button"
              aria-label="Expand sidebar"
              onClick={() => setCollapsed(false)}
              className="flex size-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-hover hover:text-fg"
            >
              <ChevronsRightIcon className="size-4" />
            </button>
          </Tip>
        </div>
      ) : null}

      <nav className="scroll-slim flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4">
        {NAV_SECTIONS.map((section, sectionIndex) => (
          <div key={section.label} className={cn(sectionIndex > 0 && "mt-5")}>
            {collapsed ? (
              sectionIndex > 0 ? <div className="mx-auto mb-3 h-px w-6 bg-edge" /> : null
            ) : (
              <p className="px-3 pt-1 pb-2 text-[13px] tracking-[0.02em] text-muted">{section.label}</p>
            )}
            <ul className="flex flex-col gap-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href)
                const badge = item.badge ? counts[item.badge] : 0
                const link = (
                  <Link
                    href={item.href === "#support" ? "/home" : item.href}
                    onClick={(event) => onItem(item, event)}
                    aria-current={active ? "page" : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    className={cn(
                      "group/nav flex h-10 items-center rounded-xl text-[15px] tracking-[0.02em] transition-colors duration-150",
                      collapsed ? "mx-auto w-10 justify-center" : "gap-3 px-3",
                      active ? "bg-hover text-fg" : "text-fg-soft hover:bg-hover/60 hover:text-fg",
                    )}
                  >
                    <item.icon className={cn("size-[18px] shrink-0", active ? "text-fg" : "text-fg-soft")} strokeWidth={1.6} />
                    {!collapsed ? (
                      <>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {badge > 0 ? (
                          <span
                            className={cn(
                              "min-w-5 rounded-md px-1.5 text-center text-[11px] leading-5 tabular-nums",
                              item.badge === "connected" ? "bg-ok/12 text-ok" : "bg-edge text-muted",
                            )}
                          >
                            {badge}
                          </span>
                        ) : null}
                      </>
                    ) : null}
                  </Link>
                )
                return (
                  <li key={item.href}>
                    {collapsed ? (
                      <Tip label={item.label} side="right">
                        {link}
                      </Tip>
                    ) : (
                      link
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}

        {!collapsed && (conversations.isPending || recent.length > 0) ? (
          <div className="mt-5">
            <p className="px-3 pt-1 pb-2 text-[13px] tracking-[0.02em] text-muted">Recent</p>
            {conversations.isPending ? (
              <div className="flex flex-col gap-1.5 px-3">
                {[0, 1, 2].map((index) => (
                  <span key={index} className="h-4 animate-pulse rounded bg-hover" style={{ width: `${80 - index * 15}%` }} />
                ))}
              </div>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {recent.map((conversation) => {
                  const active = pathname === `/campaigns/${conversation.id}`
                  const title = conversation.title || conversation.lastMessagePreview || "Untitled campaign"
                  return (
                    <li key={conversation.id}>
                      <Link
                        href={`/campaigns/${conversation.id}`}
                        onClick={onNavigate}
                        title={title}
                        className={cn(
                          "flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] transition-colors",
                          active ? "bg-hover text-fg" : "text-muted hover:bg-hover/60 hover:text-fg-soft",
                        )}
                      >
                        <span className="truncate">{title}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        ) : null}
      </nav>

      {/* Workspace */}
      <div className={cn("shrink-0 border-t border-edge p-3", collapsed && "px-2")}>
        {!collapsed && connected.length > 0 ? (
          <Link
            href="/connections"
            onClick={onNavigate}
            className="mb-2 flex items-center justify-between rounded-xl px-3 py-2 transition-colors hover:bg-hover/60"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex -space-x-1.5">
                {connectedPlatforms.slice(0, 4).map((platform) => (
                  <PlatformTile
                    key={platform}
                    platform={platform}
                    className="size-5 rounded-md ring-2 ring-panel"
                    glyphClassName="size-2.5"
                  />
                ))}
              </span>
              <span className="truncate text-[12.5px] text-fg-soft">{pluralize(connected.length, "account")}</span>
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-ok">
              <span className="size-1.5 rounded-full bg-ok" />
              Live
            </span>
          </Link>
        ) : null}

        <Menu>
          <MenuTrigger
            className={cn(
              "flex w-full items-center gap-3 rounded-xl text-left transition-colors outline-none hover:bg-hover/60 focus-visible:outline-2 focus-visible:outline-accent",
              collapsed ? "justify-center p-1" : "p-2",
            )}
            aria-label="Workspace menu"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[linear-gradient(135deg,#f5d44a_0%,#8fe36a_45%,#58c7f5_100%)] text-[15px] font-semibold text-black shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25)]">
              {initials(client.name || "Workspace")}
            </span>
            {!collapsed ? (
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[14px] text-fg">
                  <span className="truncate">{client.name}</span>
                  <ChevronDownIcon className="size-3.5 shrink-0 text-muted" />
                </span>
                <span className="block truncate text-[12px] text-muted">{workspace.name}</span>
              </span>
            ) : null}
          </MenuTrigger>
          <MenuContent side="top" align="start" className="w-60">
            <div className="px-2.5 pt-1.5 pb-2">
              <p className="truncate text-[13px] text-fg">{user.name}</p>
              <p className="truncate text-[12px] text-muted">{user.email}</p>
            </div>
            <MenuSeparator />
            <MenuLabel>Brands</MenuLabel>
            <MenuItem className="text-fg">
              <CheckIcon className="text-accent!" />
              <span className="truncate">{client.name}</span>
            </MenuItem>
            {otherBrands.map((item) => (
              <MenuItem
                key={item.id}
                onClick={() => {
                  onNavigate?.()
                  setScope({ clientId: item.id })
                  router.push("/home")
                  toast.success(`Switched to ${item.name}`)
                }}
              >
                <span className="size-4" />
                <span className="truncate">{item.name}</span>
              </MenuItem>
            ))}
            <MenuItem onClick={() => { onNavigate?.(); router.push("/settings#brands") }}>
              <PlusIcon />
              New brand
            </MenuItem>
            <MenuSeparator />
            <MenuItem onClick={() => { onNavigate?.(); router.push("/brandkit") }}>
              <PaletteIcon />
              Brandkit
            </MenuItem>
            <MenuItem onClick={() => { onNavigate?.(); router.push("/connections") }}>
              <Link2Icon />
              Connections
            </MenuItem>
            <MenuItem onClick={() => { onNavigate?.(); router.push("/settings") }}>
              <SettingsIcon />
              Workspace settings
            </MenuItem>
            <MenuSeparator />
            <MenuItem disabled={logout.isPending} onClick={signOut}>
              <LogOutIcon />
              {logout.isPending ? "Signing out…" : "Sign out"}
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </aside>
  )
}
