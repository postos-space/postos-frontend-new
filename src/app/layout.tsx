import type { Metadata } from "next"
import { DM_Sans, Geist_Mono } from "next/font/google"

import { Providers } from "@/components/providers"
import { SmoothCursor } from "@/components/ui/smooth-cursor"
import { THEME_INIT_SCRIPT } from "@/hooks/use-theme"
import "./globals.css"

const sans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
})

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "PostOS",
    template: "%s · PostOS",
  },
  description:
    "Reasoning marketing agent that drafts, schedules and publishes platform-native social posts.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Dark by default; the inline script flips to light before first paint.
    <html lang="en" className={`${sans.variable} ${mono.variable} antialiased dark`} suppressHydrationWarning>
      <head>
        {/* `text/plain` on the client: React warns about rendering <script>, and it has already run. */}
        <script
          type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
        <SmoothCursor />
      </body>
    </html>
  )
}
