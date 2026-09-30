"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { MenuIcon, PlusIcon, ZapIcon } from "lucide-react"
import { toast } from "sonner"

import { ButtonLink } from "@/components/ui/button"
import StarBorder from "@/components/reactbits/StarBorder"
import { titleFor } from "./nav"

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

      {/* Wrapped: StarBorder's own inline-block would override a `hidden` class. */}
      <span className="hidden sm:block">
        <StarBorder
          color="#d8ff5b"
          speed="5s"
          thickness={1.5}
          className="rounded-[12px]"
          innerClassName="flex h-[42px] items-center gap-2 rounded-[11px] border-[#d8ff5b]/40 bg-black px-5 text-[15px] tracking-[0.02em] text-white"
          onClick={() =>
            toast("Plans aren’t wired up yet", { description: "Billing arrives with the backend." })
          }
        >
          <ZapIcon className="size-4 fill-[#ffd43b] text-[#ffd43b]" />
          Upgrade
        </StarBorder>
      </span>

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
