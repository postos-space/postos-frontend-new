import type { Metadata } from "next"
import { DM_Sans, Geist_Mono } from "next/font/google"

import { Providers } from "@/components/providers"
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
    <html lang="en" className={`${sans.variable} ${mono.variable} antialiased`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
