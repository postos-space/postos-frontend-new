import { addMonths, addYears } from "date-fns"

import type { BillingInterval, BillingPlan, PaidPlan, PlanPrice } from "@/api/types"

const RANK: Record<BillingPlan, number> = { FREE: 0, CREATOR: 1, AGENCY: 2 }

export const PLAN_NAMES: Record<BillingPlan, string> = { FREE: "Free", CREATOR: "Creator", AGENCY: "Agency" }

/** "₹1,499" — whole amounts without decimals, Indian digit grouping for INR. */
export function formatMoney(amount: number, currency: string): string {
  const major = amount / 100
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major)
}

export function findPrice(prices: PlanPrice[], plan: PaidPlan, interval: BillingInterval): PlanPrice | undefined {
  return prices.find((price) => price.plan === plan && price.interval === interval)
}

/** What a plan shows as its headline "/month" figure. Yearly is spread over 12 months, rounded down. */
export function perMonth(price: PlanPrice): number {
  if (price.interval === "MONTHLY") return price.amount
  return Math.floor(price.amount / 12 / 100) * 100
}

export type PlanAction =
  | { kind: "buy"; label: string }
  | { kind: "extend"; label: string }
  | { kind: "current"; label: string }
  | { kind: "included"; label: string }

/**
 * The button on a plan card. Buying the plan you have extends it; a lower
 * plan (or Free) is already covered by the one you're on — the API refuses
 * downgrades.
 */
export function planAction(current: BillingPlan, target: BillingPlan): PlanAction {
  if (target === "FREE") {
    return current === "FREE"
      ? { kind: "current", label: "Your current plan" }
      : { kind: "included", label: `Included in ${PLAN_NAMES[current]}` }
  }
  if (current === target) return { kind: "extend", label: "Extend plan" }
  if (RANK[target] < RANK[current]) return { kind: "included", label: `Included in ${PLAN_NAMES[current]}` }
  return { kind: "buy", label: `Upgrade to ${PLAN_NAMES[target]}` }
}

/**
 * The period a payment would buy, as the API computes it: paying for the plan
 * you're on extends it from its end date; anything else starts today.
 */
export function previewPeriod(
  billing: { plan: BillingPlan; renewsAt: string | null },
  plan: PaidPlan,
  interval: BillingInterval,
  now: Date,
): { start: Date; end: Date; extending: boolean } {
  const renewsAt = billing.renewsAt ? new Date(billing.renewsAt) : null
  const extending = billing.plan === plan && renewsAt !== null && renewsAt > now
  const start = extending ? renewsAt : now
  return { start, end: interval === "YEARLY" ? addYears(start, 1) : addMonths(start, 1), extending }
}

/** What a year costs compared with paying monthly for twelve months. */
export function yearlySaving(prices: PlanPrice[], plan: PaidPlan): number {
  const monthly = findPrice(prices, plan, "MONTHLY")
  const yearly = findPrice(prices, plan, "YEARLY")
  return monthly && yearly ? Math.max(0, monthly.amount * 12 - yearly.amount) : 0
}

/** `/upgrade/creator?billing=yearly` */
export function subscribeHref(plan: PaidPlan, interval: BillingInterval): string {
  return `/upgrade/${plan.toLowerCase()}${interval === "YEARLY" ? "?billing=yearly" : ""}`
}

/** The plan in a subscribe URL segment, or null if it isn't one. */
export function parsePlanSlug(slug: string | undefined): PaidPlan | null {
  const plan = slug?.toUpperCase()
  return plan === "CREATOR" || plan === "AGENCY" ? plan : null
}

export function parseInterval(value: string | null): BillingInterval {
  return value === "yearly" ? "YEARLY" : "MONTHLY"
}
