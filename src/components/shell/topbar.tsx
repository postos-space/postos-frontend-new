"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { MenuIcon, PlusIcon } from "lucide-react"

import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler"
import { ButtonLink } from "@/components/ui/button"
import { titleFor } from "./nav"
import { UpgradeButton } from "./upgrade-button"

export function TopBar({ onOpenNav }: { onOpenNav: () => void }) {
  const pathname = usePathname()
  const title = titleFor(pathname)

  return (
    <header className="flex h-[72px] shrink-0 items-center gap-3 px-4 md:px-8">
      <button
        type="button"
        aria-label="Open navigation"
        onClick={onOpenNav}
        className="-ml-1 flex size-9 items-center justify-center rounded-lg text-fg-soft hover:bg-hover md:hidden"
      >
        <MenuIcon className="size-5" />
      </button>
      <h1 className="min-w-0 flex-1 truncate text-[20px] tracking-[0.02em] text-fg">{title}</h1>

      <AnimatedThemeToggler
        aria-label="Toggle light and dark mode"
        className="flex size-[44px] shrink-0 items-center justify-center rounded-[12px] border border-edge text-fg-soft transition-colors hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        iconClassName="size-[18px]"
        duration={500}
      />

      <UpgradeButton className="hidden sm:block" />

      <ButtonLink
        href="/create"
        variant="primary"
        className="h-[44px] gap-2 rounded-[12px] px-4 text-[15px] tracking-[0.02em] sm:px-5"
      >
        <PlusIcon className="size-4" strokeWidth={2.2} />
        Create
      </ButtonLink>
    </header>
  )
}
