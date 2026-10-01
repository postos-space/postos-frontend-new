import {
  CalendarClockIcon,
  ChartColumnIcon,
  CompassIcon,
  FolderIcon,
  ImagesIcon,
  LifeBuoyIcon,
  Link2Icon,
  PaletteIcon,
  SettingsIcon,
  SparklesIcon,
  SquarePlusIcon,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  /** Which counter to show beside it, if any. */
  badge?: "scheduled" | "campaigns" | "connected"
}

export const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Home",
    items: [
      { href: "/home", label: "Explore", icon: CompassIcon },
      { href: "/create", label: "Create", icon: SquarePlusIcon },
      { href: "/schedule", label: "Schedule", icon: CalendarClockIcon, badge: "scheduled" },
      { href: "/analytics", label: "Analytics", icon: ChartColumnIcon },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/campaigns", label: "Campaigns", icon: FolderIcon, badge: "campaigns" },
      { href: "/assets", label: "Assets", icon: ImagesIcon },
      { href: "/brandkit", label: "Brandkit", icon: PaletteIcon },
      { href: "/connections", label: "Connections", icon: Link2Icon, badge: "connected" },
    ],
  },
  {
    label: "Resources",
    items: [
      { href: "/settings", label: "Settings", icon: SettingsIcon },
      { href: "/upgrade", label: "Plans", icon: SparklesIcon },
      { href: "#support", label: "Support", icon: LifeBuoyIcon },
    ],
  },
]

/** Title shown in the top bar for each section. */
export function titleFor(pathname: string) {
  const section = pathname.split("/")[1]
  const map: Record<string, string> = {
    home: "Explore",
    create: "Create",
    schedule: "Schedule",
    analytics: "Analytics",
    campaigns: "Campaigns",
    assets: "Assets",
    brandkit: "Brandkit",
    connections: "Connections",
    settings: "Settings",
    upgrade: "Upgrade",
  }
  return map[section] ?? "PostOS"
}

export function isActive(pathname: string, href: string) {
  if (href === "/create") return pathname === "/create"
  return pathname === href || pathname.startsWith(`${href}/`)
}
