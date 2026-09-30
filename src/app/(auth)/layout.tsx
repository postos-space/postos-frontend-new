import { Wordmark } from "@/components/brand/logo"
import { Showreel } from "@/components/showreel/showreel"
import { SupportLauncher } from "@/components/support-launcher"

/**
 * Shared by /signup and /login so the showreel keeps playing when the user
 * switches between them.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="auth-wash min-h-dvh lg:grid lg:grid-cols-[40%_60%]">
      <section className="flex min-h-dvh flex-col items-center justify-center px-4 py-14 sm:px-10">
        {children}
        <Wordmark className="mt-[76px] h-7" />
      </section>

      {/* Decorative, so it drops out below lg and the form stands alone. */}
      <aside aria-hidden className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh lg:py-9 lg:pr-9">
        <Showreel className="h-full" />
      </aside>

      <SupportLauncher />
    </main>
  )
}
