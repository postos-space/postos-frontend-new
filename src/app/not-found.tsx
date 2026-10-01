import Image from "next/image"
import Link from "next/link"

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg px-4 text-center text-fg [color-scheme:dark]">
      <Image src="/short-logo.png" alt="" width={564} height={564} className="size-10" />
      <div>
        <h1 className="text-[22px] tracking-[0.01em]">This page doesn’t exist</h1>
        <p className="mt-1.5 text-[14px] text-muted">The link may be old, or the address has a typo.</p>
      </div>
      <Link
        href="/home"
        className="mt-1 flex h-10 items-center rounded-xl bg-fg px-4 text-[14px] text-bg transition-colors hover:bg-fg/85"
      >
        Back to PostOS
      </Link>
    </main>
  )
}
