import Image from "next/image"

import { cn } from "@/lib/cn"

/** The full PostOS wordmark (ribbon "p" + "ostos"). Source is 907×261. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Image
      src="/postos-logo.png"
      alt="PostOS"
      width={907}
      height={261}
      priority
      className={cn("h-7 w-auto select-none", className)}
    />
  )
}
