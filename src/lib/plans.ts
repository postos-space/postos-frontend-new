import type { BillingPlan } from "@/api/types"

/**
 * What each plan includes: the plan cards, the comparison table and the
 * subscribe page all read from here. Prices come from the API.
 */

export const PLAN_ORDER: BillingPlan[] = ["FREE", "CREATOR", "AGENCY"]

export type PlanTier = {
  plan: BillingPlan
  name: string
  tagline: string
  /** The few lines that set this plan apart, shown on its card. */
  highlights: string[]
  badge?: string
}

export const PLAN_TIERS: Record<BillingPlan, PlanTier> = {
  FREE: {
    plan: "FREE",
    name: "Free",
    tagline: "Try PostOS on one brand.",
    highlights: [
      "1 brand, up to 3 social accounts",
      "20 AI-written posts a month",
      "30 scheduled posts a month",
      "Calendar and approvals",
      "30 days of analytics",
    ],
  },
  CREATOR: {
    plan: "CREATOR",
    name: "Creator",
    tagline: "For creators and business owners.",
    highlights: [
      "1 brand, unlimited social accounts",
      "300 AI posts and 100 AI images a month",
      "Web research before every campaign",
      "Month planning and best-time auto-publish",
      "Insights and the learning loop",
      "3 team members",
    ],
  },
  AGENCY: {
    plan: "AGENCY",
    name: "Agency",
    tagline: "For agencies, franchisors and multi-brand teams.",
    badge: "Best for agencies",
    highlights: [
      "Unlimited brands, each with its own memory",
      "2,000 AI posts and 500 AI images a month",
      "Unlimited team members",
      "Everything in Creator",
      "Priority support",
    ],
  },
}

/** true = included, false = not included, string = a limit. */
export type PlanValue = boolean | string

export type ComparisonRow = {
  label: string
  description: string
  values: Record<BillingPlan, PlanValue>
}

export type ComparisonGroup = { title: string; rows: ComparisonRow[] }

const all = (value: PlanValue): Record<BillingPlan, PlanValue> => ({ FREE: value, CREATOR: value, AGENCY: value })
const paidOnly: Record<BillingPlan, PlanValue> = { FREE: false, CREATOR: true, AGENCY: true }

export const COMPARISON: ComparisonGroup[] = [
  {
    title: "Brands and channels",
    rows: [
      {
        label: "Brands",
        description: "A brand is one client: its own channels, brand kit, memory, campaigns and calendar.",
        values: { FREE: "1", CREATOR: "1", AGENCY: "Unlimited" },
      },
      {
        label: "Social accounts",
        description: "Profiles and pages you can connect, across all networks.",
        values: { FREE: "3", CREATOR: "Unlimited", AGENCY: "Unlimited" },
      },
      {
        label: "All social networks",
        description: "Instagram, Facebook, LinkedIn, X, TikTok and YouTube.",
        values: all(true),
      },
      {
        label: "Team members",
        description: "People who can create, review and approve in this workspace.",
        values: { FREE: "1", CREATOR: "3", AGENCY: "Unlimited" },
      },
    ],
  },
  {
    title: "AI content",
    rows: [
      {
        label: "AI campaign agent",
        description: "Describe a campaign in chat; the agent plans it and writes every post.",
        values: all(true),
      },
      {
        label: "AI posts per month",
        description: "Platform-native posts the agent writes. Editing a post you already have doesn’t count.",
        values: { FREE: "20", CREATOR: "300", AGENCY: "2,000" },
      },
      {
        label: "AI images per month",
        description: "Visuals the Creative agent generates for your posts.",
        values: { FREE: "5", CREATOR: "100", AGENCY: "500" },
      },
      {
        label: "Platform-native rewrites",
        description: "Length, hook, format and aspect ratio adapted for each channel, in one brand voice.",
        values: all(true),
      },
      {
        label: "Web research",
        description: "Before writing, the Research agent reads current sources, your website and past posts.",
        values: paidOnly,
      },
      {
        label: "Brand memory",
        description: "Each brand’s voice, audience and do’s and don’ts, kept separate from every other brand.",
        values: all(true),
      },
    ],
  },
  {
    title: "Planning and publishing",
    rows: [
      {
        label: "Scheduled posts per month",
        description: "Posts queued to publish automatically.",
        values: { FREE: "30", CREATOR: "Unlimited", AGENCY: "Unlimited" },
      },
      {
        label: "Calendar: month, week and day",
        description: "See and re-time everything that’s planned.",
        values: all(true),
      },
      {
        label: "Approval before publishing",
        description: "Nothing goes out until you approve it.",
        values: all(true),
      },
      {
        label: "Month planning",
        description: "One sentence plans a month: pillars, cadence, channel mix and launch days.",
        values: paidOnly,
      },
      {
        label: "Best-time auto-publish",
        description: "Each post goes out when that channel’s audience is most active.",
        values: paidOnly,
      },
    ],
  },
  {
    title: "Analytics and learning",
    rows: [
      {
        label: "Analytics",
        description: "Impressions, engagement, followers and saves across connected channels.",
        values: all(true),
      },
      {
        label: "Analytics history",
        description: "How far back you can look.",
        values: { FREE: "30 days", CREATOR: "12 months", AGENCY: "24 months" },
      },
      {
        label: "Insights and recommendations",
        description: "The two or three things that moved results, and what to change next.",
        values: paidOnly,
      },
      {
        label: "Learning loop",
        description: "Results reshape next month’s pillars, timing and mix before you ask.",
        values: paidOnly,
      },
    ],
  },
  {
    title: "Library and support",
    rows: [
      {
        label: "Brand kit",
        description: "Logo, voice, audience and guidelines the agent writes from.",
        values: all(true),
      },
      {
        label: "Media library storage",
        description: "Images uploaded or generated for your posts.",
        values: { FREE: "1 GB", CREATOR: "25 GB", AGENCY: "250 GB" },
      },
      {
        label: "Support",
        description: "How you reach us.",
        values: { FREE: "Email", CREATOR: "Email", AGENCY: "Priority" },
      },
    ],
  },
]
