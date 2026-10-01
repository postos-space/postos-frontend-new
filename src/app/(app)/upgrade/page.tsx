"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { format } from "date-fns"
import { CheckIcon, ChevronDownIcon, InfoIcon } from "lucide-react"

import { useBilling } from "@/api/hooks/use-billing"
import { useScopeContext } from "@/api/scope-context"
import type { Billing, BillingInterval, BillingPlan, Payment } from "@/api/types"
import { cn } from "@/lib/cn"
import { COMPARISON, PLAN_ORDER, PLAN_TIERS } from "@/lib/plans"
import {
  findPrice,
  formatMoney,
  parseInterval,
  perMonth,
  planAction,
  PLAN_NAMES,
  subscribeHref,
} from "@/lib/pricing"
import { PageContainer } from "@/components/home/section"
import { PlanValueCell } from "@/components/billing/plan-value"
import RubberSegment from "@/components/reactbits/RubberSegment"
import { Button, ButtonLink } from "@/components/ui/button"
import { ErrorState, Skeleton } from "@/components/ui/loader"
import { Tip } from "@/components/ui/tooltip"

const FAQ = [
  {
    q: "What’s free, and for how long?",
    a: "Free has no time limit. It covers one brand with up to three social accounts, 20 AI-written posts and 30 scheduled posts a month, the calendar, approvals and 30 days of analytics. Web research, month planning, best-time publishing, insights and the learning loop are on paid plans.",
  },
  {
    q: "What counts as a brand?",
    a: "A brand is one client: its own connected channels, brand kit, memory, campaigns and calendar. Free and Creator include one brand; Agency has no limit, and no brand’s memory ever reaches another.",
  },
  {
    q: "Can I change plans later?",
    a: "Move from Free or Creator to Agency at any time; the new plan starts the day you pay. Buying the plan you’re already on adds another month or year to it.",
  },
  {
    q: "Does my plan renew automatically?",
    a: "Not yet. Plans are prepaid for a month or a year, and the end date is shown on this page. Extend any time before it; afterwards the workspace returns to Free. Nothing you made is deleted.",
  },
  {
    q: "Who handles my payment details?",
    a: "Razorpay. Cards, UPI and netbanking are entered in Razorpay’s own window; PostOS never sees them.",
  },
]

function UpgradeView() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const interval = parseInterval(params.get("billing"))
  const { workspace } = useScopeContext()
  const billing = useBilling()

  // Kept in the URL so the subscribe page and the back button agree on it.
  const setBillingInterval = (next: BillingInterval) =>
    router.replace(next === "YEARLY" ? `${pathname}?billing=yearly` : pathname, { scroll: false })

  return (
    <PageContainer className="max-w-6xl">
      <header className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[24px] tracking-[0.01em] text-fg">Plans for {workspace.name}</h2>
          <p className="mt-1 text-[14px] text-muted">
            {billing.data ? <PlanStatus billing={billing.data} /> : "Every plan includes the AI campaign agent and every network."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full bg-accent-soft px-2.5 py-1 text-[12px] text-accent sm:inline">
            Yearly: 2 months free
          </span>
          <RubberSegment
            aria-label="Billing period"
            value={interval}
            onChange={(next) => setBillingInterval(next as BillingInterval)}
            items={[
              { value: "MONTHLY", label: "Monthly" },
              { value: "YEARLY", label: "Yearly" },
            ]}
            trackColor="var(--app-raised)"
            thumbColor="var(--app-fg)"
            textColor="var(--app-fg-soft)"
            activeTextColor="var(--app-bg)"
            radius={18}
            inset={3}
          />
        </div>
      </header>

      {billing.isPending ? (
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PLAN_ORDER.map((plan) => (
            <Skeleton key={plan} className="h-[420px] rounded-[22px]" />
          ))}
        </div>
      ) : billing.isError ? (
        <ErrorState error={billing.error} title="Couldn’t load plans" onRetry={() => billing.refetch()} className="mt-6" />
      ) : (
        <>
          <div className="stagger mt-6 grid gap-4 md:grid-cols-3">
            {PLAN_ORDER.map((plan) => (
              <PlanCard key={plan} plan={plan} billing={billing.data} interval={interval} />
            ))}
          </div>
          <Comparison billing={billing.data} interval={interval} />
          {billing.data.payments.length > 0 ? <PaymentHistory payments={billing.data.payments} /> : null}
        </>
      )}

      <Faq />
    </PageContainer>
  )
}

export default function UpgradePage() {
  return (
    <React.Suspense>
      <UpgradeView />
    </React.Suspense>
  )
}

function PlanStatus({ billing }: { billing: Billing }) {
  if (billing.plan === "FREE") return <>You’re on the Free plan.</>
  return (
    <>
      You’re on {PLAN_NAMES[billing.plan]}
      {billing.renewsAt ? `, paid through ${format(new Date(billing.renewsAt), "d MMM yyyy")}` : ""}.
    </>
  )
}

/** "₹1,249" and its billing note, for any plan including Free. */
function priceParts(billing: Billing, plan: BillingPlan, interval: BillingInterval) {
  if (plan === "FREE") return { amount: "₹0", note: "Free forever" }
  const price = findPrice(billing.prices, plan, interval)
  if (!price) return { amount: "—", note: "Price unavailable" }
  return {
    amount: formatMoney(perMonth(price), price.currency),
    note: interval === "YEARLY" ? `${formatMoney(price.amount, price.currency)} billed yearly` : "Billed monthly",
  }
}

function PlanCard({ plan, billing, interval }: { plan: BillingPlan; billing: Billing; interval: BillingInterval }) {
  const tier = PLAN_TIERS[plan]
  const action = planAction(billing.plan, plan)
  const current = billing.plan === plan
  const { amount, note } = priceParts(billing, plan, interval)

  return (
    <article
      aria-label={`${tier.name} plan`}
      className={cn("flex flex-col rounded-[22px] border bg-card p-6", tier.badge ? "border-accent/45" : "border-edge")}
    >
      <div className="flex items-center gap-2">
        <h3 className="text-[17px] tracking-[0.02em] text-fg">{tier.name}</h3>
        {current ? (
          <span className="rounded-full bg-edge px-2 py-0.5 text-[11px] text-fg-soft">Current plan</span>
        ) : tier.badge ? (
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">{tier.badge}</span>
        ) : null}
      </div>
      <p className="mt-1 text-[13.5px] text-muted">{tier.tagline}</p>

      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="text-[34px] leading-none tracking-[-0.01em] text-fg">{amount}</span>
        <span className="text-[14px] text-muted">/month</span>
      </p>
      <p className="mt-1.5 text-[12.5px] text-faint">{note}</p>

      <div className="mt-6">
        {plan !== "FREE" && (action.kind === "buy" || action.kind === "extend") ? (
          <ButtonLink
            href={subscribeHref(plan, interval)}
            variant={action.kind === "buy" ? "primary" : "secondary"}
            className="w-full"
          >
            {action.label}
          </ButtonLink>
        ) : (
          <Button variant="secondary" className="w-full" disabled>
            {action.label}
          </Button>
        )}
      </div>

      <ul className="mt-6 flex flex-col gap-2.5 border-t border-edge pt-5">
        {tier.highlights.map((line) => (
          <li key={line} className="flex gap-2.5 text-[13.5px] text-fg-soft">
            <CheckIcon className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={2.2} />
            {line}
          </li>
        ))}
      </ul>
    </article>
  )
}

function Comparison({ billing, interval }: { billing: Billing; interval: BillingInterval }) {
  return (
    <section aria-labelledby="compare-heading" className="mt-10 rounded-[22px] border border-edge bg-card">
      <div className="px-6 pt-6">
        <h2 id="compare-heading" className="text-[17px] tracking-[0.02em] text-fg">
          Compare plans
        </h2>
        <p className="mt-1 text-[13.5px] text-muted">Everything each plan includes, and what’s only on paid plans.</p>
      </div>

      {/* relative: keeps the cells’ sr-only labels inside the scroll box, so only the table scrolls. */}
      <div className="scroll-slim relative mt-4 overflow-x-auto pb-2">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr>
              <th scope="col" className="w-[40%] px-6 pb-4">
                <span className="sr-only">Feature</span>
              </th>
              {PLAN_ORDER.map((plan) => (
                <th key={plan} scope="col" className="px-4 pb-4 align-bottom font-normal">
                  <span className="block text-[14px] text-fg">{PLAN_TIERS[plan].name}</span>
                  <span className="block text-[12.5px] text-muted">{priceParts(billing, plan, interval).amount}/month</span>
                </th>
              ))}
            </tr>
          </thead>
          {COMPARISON.map((group) => (
            <tbody key={group.title}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={PLAN_ORDER.length + 1}
                  className="bg-panel px-6 py-2 text-[11.5px] font-normal tracking-[0.06em] text-muted uppercase"
                >
                  {group.title}
                </th>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.label} className="border-t border-edge">
                  <th scope="row" className="px-6 py-3 font-normal">
                    <span className="flex items-center gap-1.5 text-[13.5px] text-fg-soft">
                      {row.label}
                      <Tip label={row.description}>
                        <button
                          type="button"
                          aria-label={`About ${row.label}`}
                          className="rounded-full p-0.5 text-faint transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <InfoIcon className="size-3.5" />
                        </button>
                      </Tip>
                    </span>
                  </th>
                  {PLAN_ORDER.map((plan) => (
                    <td key={plan} className={cn("px-4 py-3", billing.plan === plan && "bg-hover/40")}>
                      <PlanValueCell value={row.values[plan]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  )
}

function PaymentHistory({ payments }: { payments: Payment[] }) {
  return (
    <section className="mt-10 rounded-[22px] border border-edge bg-card p-6">
      <h2 className="mb-4 text-[17px] tracking-[0.02em] text-fg">Payments</h2>
      <ul className="flex flex-col gap-1.5">
        {payments.map((payment) => (
          <li key={payment.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-panel px-3 py-2.5 text-[13.5px]">
            <span className="min-w-0 flex-1 text-fg">
              {PLAN_NAMES[payment.plan]} · {payment.interval === "YEARLY" ? "yearly" : "monthly"}
            </span>
            <span className="text-fg-soft">{formatMoney(payment.amount, payment.currency)}</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] lowercase",
                payment.status === "PAID"
                  ? "bg-ok/15 text-ok"
                  : payment.status === "FAILED"
                    ? "bg-bad/15 text-bad"
                    : "bg-edge text-muted",
              )}
            >
              {payment.status === "CREATED" ? "not completed" : payment.status}
            </span>
            <span className="w-24 text-right text-[12px] text-faint">
              {format(new Date(payment.paidAt ?? payment.createdAt), "d MMM yyyy")}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Faq() {
  return (
    <section className="mt-10 rounded-[22px] border border-edge bg-card p-6">
      <h2 className="mb-3 text-[17px] tracking-[0.02em] text-fg">Questions</h2>
      <div className="flex flex-col">
        {FAQ.map((item) => (
          <details key={item.q} className="group border-t border-edge first:border-t-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-[14px] text-fg-soft hover:text-fg [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDownIcon className="size-4 shrink-0 text-faint transition-transform group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-[13.5px] leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
