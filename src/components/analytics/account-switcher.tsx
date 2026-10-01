"use client"

import * as React from "react"
import { ChevronDownIcon } from "lucide-react"

import type { AnalyticsAccount } from "@/api/types"
import { formatMetric } from "@/lib/analytics"
import { initials } from "@/lib/format"
import { platformId } from "@/lib/platforms"
import { PlatformTile } from "@/components/platform-glyph"
import { Menu, MenuContent, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/ui/menu"

/** Avatar with the platform's mark in the corner. */
export function AccountAvatar({ account, size = 36 }: { account: AnalyticsAccount; size?: number }) {
  const [broken, setBroken] = React.useState(false)
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {account.avatarUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element -- provider avatar URL
        <img
          src={account.avatarUrl}
          alt=""
          // Provider CDN links expire; fall back to initials rather than a broken image.
          onError={() => setBroken(true)}
          className="size-full rounded-full object-cover"
        />
      ) : (
        <span className="flex size-full items-center justify-center rounded-full bg-raised text-[12px] text-fg-soft">
          {initials(account.accountName)}
        </span>
      )}
      <PlatformTile
        platform={platformId(account.platform)}
        className="absolute -right-1 -bottom-1 size-4 rounded-full ring-2 ring-card"
        glyphClassName="size-2.5"
      />
    </span>
  )
}

export function AccountSwitcher({
  accounts,
  active,
  onSelect,
}: {
  accounts: AnalyticsAccount[]
  active: AnalyticsAccount
  onSelect: (accountId: string) => void
}) {
  return (
    <Menu>
      <MenuTrigger
        aria-label={`Account: ${active.accountName}. Switch account`}
        className="flex items-center gap-2.5 rounded-full border border-edge bg-raised/60 py-1.5 pr-3 pl-1.5 text-left transition-colors hover:bg-hover"
      >
        <AccountAvatar account={active} size={32} />
        <span className="min-w-0">
          <span className="block max-w-[200px] truncate text-[14px] leading-tight text-fg">{active.accountName}</span>
          <span className="block text-[11.5px] text-muted">
            {active.status === "NEEDS_RECONNECT"
              ? "Needs reconnecting"
              : active.followerCount !== null
                ? `${formatMetric(active.followerCount, "count")} followers`
                : "Connected"}
          </span>
        </span>
        <ChevronDownIcon className="size-4 text-muted" />
      </MenuTrigger>
      <MenuContent align="start" className="w-72">
        <MenuLabel>Connected accounts</MenuLabel>
        <MenuRadioGroup value={active.id} onValueChange={(value) => onSelect(value as string)}>
          {accounts.map((account) => (
            <MenuRadioItem key={account.id} value={account.id} closeOnClick className="gap-3">
              <AccountAvatar account={account} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-fg">{account.accountName}</span>
                <span className="block text-[11.5px] text-muted">
                  {account.followerCount !== null ? `${formatMetric(account.followerCount, "count")} followers` : " "}
                </span>
              </span>
              {account.unavailable ? (
                <span
                  title={account.unavailable.message}
                  className="shrink-0 rounded-full bg-raised px-1.5 py-0.5 text-[10px] tracking-[0.04em] text-muted uppercase"
                >
                  No data
                </span>
              ) : account.needsReconnect || account.status === "NEEDS_RECONNECT" ? (
                <span className="shrink-0 rounded-full bg-warn/15 px-1.5 py-0.5 text-[10px] tracking-[0.04em] text-warn uppercase">
                  Reconnect
                </span>
              ) : null}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}
