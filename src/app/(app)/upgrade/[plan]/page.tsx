"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation"
import { format } from "date-fns"
import {
  ArrowLeftIcon,
  CheckIcon,
  CircleCheckIcon,
  FlaskConicalIcon,
  InfoIcon,
  LockIcon,
  SearchXIcon,
} from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useBilling, useConfirmPayment, useStartCheckout } from "@/api/hooks/use-billing"
import { useScopeContext } from "@/api/scope-context"
import type { Billing, BillingInterval, PaidPlan } from "@/api/types"
import { cn } from "@/lib/cn"
import { PLAN_TIERS } from "@/lib/plans"
import {
  findPrice,
  formatMoney,
  parseInterval,
  parsePlanSlug,
  perMonth,
  planAction,
  PLAN_NAMES,
  previewPeriod,
  yearlySaving,
} from "@/lib/pricing"
import { openCheckout } from "@/lib/razorpay"
import { useNow } from "@/hooks/use-now"
import { PageContainer } from "@/components/home/section"
import { Button, ButtonLink } from "@/components/ui/button"
import { ErrorState, Skeleton, Spinner } from "@/components/ui/loader"

type Stage = "idle" | "paying" | "confirming"

const day = (date: Date) => format(date, "d MMM yyyy")

function SubscribeView() {
  const { plan: slug } = useParams<{ plan: string }>()
  const plan = parsePlanSlug(slug)
  const params = useSearchParams()
  const interval = parseInterval(params.get("billing"))
  const billing = useBilling()
  const [paid, setPaid] = React.useState<{ billing: Billing; paymentId: string } | null>(null)

  if (!plan) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <SearchXIcon className="size-8 text-faint" />
        <div>
          <p className="text-[16px] text-fg">There’s no such plan</p>
          <p className="mt-1 text-[13.5px] text-muted">Pick Creator or Agency from the plans page.</p>
        </div>
        <ButtonLink href="/upgrade" variant="secondary" size="sm">
          All plans
        </ButtonLink>
      </div>
    )
  }

  const plansHref = `/upgrade${interval === "YEARLY" ? "?billing=yearly" : ""}`

  return (
    <PageContainer className="max-w-5xl">
      <Link
        href={plansHref}
        className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-fg"
      >
        <ArrowLeftIcon className="size-3.5" />
        All plans
      </Link>

      {paid ? (
        <Success billing={paid.billing} paymentId={paid.paymentId} />
      ) : billing.isPending ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-[480px] rounded-[22px]" />
          <Skeleton className="h-[360px] rounded-[22px]" />
        </div>
      ) : billing.isError ? (
        <ErrorState error={billing.error} title="Couldn’t load your plan" onRetry={() => billing.refetch()} className="mt-6" />
      ) : (
        <Checkout
          plan={plan}
          interval={interval}
          billing={billing.data}
          onPaid={(updated, paymentId) => setPaid({ billing: updated, paymentId })}
        />
      )}
    </PageContainer>
  )
}

export default function SubscribePage() {
  return (
    <React.Suspense>
      <SubscribeView />
    </React.Suspense>
  )
}

function Checkout({
  plan,
  interval,
  billing,
  onPaid,
}: {
  plan: PaidPlan
  interval: BillingInterval
  billing: Billing
  onPaid: (billing: Billing, paymentId: string) => void
}) {
  const router = useRouter()
  const pathname = usePathname()
  const now = useNow()
  const { workspace, user } = useScopeContext()
  const startCheckout = useStartCheckout()
  const confirmPayment = useConfirmPayment()
  const [stage, setStage] = React.useState<Stage>("idle")

  const tier = PLAN_TIERS[plan]
  const price = findPrice(billing.prices, plan, interval)
  const action = planAction(billing.plan, plan)
  const period = previewPeriod(billing, plan, interval, new Date(now))
  const canManage = workspace.role === "OWNER" || workspace.role === "ADMIN"

  const blocker = !billing.checkoutEnabled
    ? "Payments aren’t set up yet: the API has no Razorpay keys."
    : !canManage
      ? "Only workspace owners and admins can change the plan."
      : action.kind === "included"
        ? `${workspace.name} is on ${PLAN_NAMES[billing.plan]}, which already includes everything in ${tier.name}.`
        : !price
          ? "This price isn’t available right now."
          : null

  const setBillingInterval = (next: BillingInterval) =>
    router.replace(next === "YEARLY" ? `${pathname}?billing=yearly` : pathname, { scroll: false })

  const pay = async () => {
    setStage("paying")
    try {
      let result
      try {
        const checkout = await startCheckout.mutateAsync({ plan, interval })
        result = await openCheckout(checkout, {
          onFailedAttempt: (reason) =>
            toast.error("Payment didn’t go through", { description: `${reason} You can try again in the same window.` }),
        })
      } catch (error) {
        toast.error("Couldn’t start checkout", { description: errorMessage(error) })
        return
      }
      if (!result) {
        toast("Checkout closed", { description: "You weren’t charged." })
        return
      }
      setStage("confirming")
      try {
        onPaid(await confirmPayment.mutateAsync(result), result.razorpayPaymentId)
      } catch (error) {
        toast.error("Payment received, but we couldn’t confirm it yet", {
          description: `${errorMessage(error)}. Keep payment ID ${result.razorpayPaymentId} for support.`,
          duration: 20_000,
        })
      }
    } finally {
      setStage("idle")
    }
  }

  return (
    <>
      <div className="mt-4">
        <h2 className="text-[24px] tracking-[0.01em] text-fg">
          {action.kind === "extend" ? `Extend ${tier.name}` : `Subscribe to ${tier.name}`}
        </h2>
        <p className="mt-1 text-[14px] text-muted">{tier.tagline}</p>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-6">
          <Section title="Billing period">
            <div role="radiogroup" aria-label="Billing period" className="grid gap-3 sm:grid-cols-2">
              {(["MONTHLY", "YEARLY"] as const).map((option) => {
                const optionPrice = findPrice(billing.prices, plan, option)
                const saving = yearlySaving(billing.prices, plan)
                const selected = option === interval
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setBillingInterval(option)}
                    className={cn(
                      "flex flex-col items-start rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      selected ? "border-accent bg-accent-soft" : "border-edge bg-panel hover:bg-hover",
                    )}
                  >
                    <span className="flex w-full items-center justify-between gap-2">
                      <span className="text-[14px] text-fg">{option === "MONTHLY" ? "Monthly" : "Yearly"}</span>
                      {option === "YEARLY" && saving > 0 ? (
                        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">2 months free</span>
                      ) : null}
                    </span>
                    <span className="mt-2 text-[20px] text-fg">
                      {optionPrice ? formatMoney(optionPrice.amount, optionPrice.currency) : "—"}
                      <span className="text-[13px] text-muted"> / {option === "MONTHLY" ? "month" : "year"}</span>
                    </span>
                    <span className="mt-1 text-[12.5px] text-muted">
                      {optionPrice && option === "YEARLY"
                        ? `${formatMoney(perMonth(optionPrice), optionPrice.currency)}/month · save ${formatMoney(saving, optionPrice.currency)}`
                        : "Pay month to month"}
                    </span>
                  </button>
                )
              })}
            </div>
          </Section>

          <Section title="What you get">
            <ul className="flex flex-col gap-2.5">
              {tier.highlights.map((line) => (
                <li key={line} className="flex gap-2.5 text-[13.5px] text-fg-soft">
                  <CheckIcon className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={2.2} />
                  {line}
                </li>
              ))}
            </ul>
            <Link href="/upgrade" className="text-[13px] text-accent hover:underline">
              Compare all plans
            </Link>
          </Section>

          <Section title="Workspace">
            <dl className="grid gap-3 text-[13.5px] sm:grid-cols-2">
              <div>
                <dt className="text-muted">Upgrading</dt>
                <dd className="mt-0.5 text-fg">{workspace.name}</dd>
              </div>
              <div>
                <dt className="text-muted">Receipts and billing contact</dt>
                <dd className="mt-0.5 truncate text-fg">{user.email}</dd>
              </div>
            </dl>
          </Section>
        </div>

        <aside
          aria-label="Order summary"
          className="rounded-[22px] border border-edge bg-card p-6 lg:sticky lg:top-2"
        >
          <h3 className="text-[17px] tracking-[0.02em] text-fg">Order summary</h3>
          <dl className="mt-5 flex flex-col gap-3 text-[13.5px]">
            <SummaryRow label="Plan" value={tier.name} />
            <SummaryRow label="Billing" value={interval === "YEARLY" ? "Yearly" : "Monthly"} />
            <SummaryRow
              label={period.extending ? "Adds to your plan from" : "Starts"}
              value={period.extending ? day(period.start) : "Today"}
            />
            <SummaryRow label="Paid through" value={day(period.end)} />
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-edge pt-5">
            <span className="text-[14px] text-fg-soft">Due today</span>
            <span className="text-[26px] tracking-[-0.01em] text-fg">
              {price ? formatMoney(price.amount, price.currency) : "—"}
            </span>
          </div>
          {billing.plan !== "FREE" && action.kind === "buy" ? (
            <p className="mt-2 text-[12.5px] text-muted">
              Your {PLAN_NAMES[billing.plan]} plan is replaced today; unused time isn’t refunded.
            </p>
          ) : null}

          {blocker ? (
            <p className="mt-5 flex gap-2 rounded-xl bg-panel px-3 py-2.5 text-[13px] text-fg-soft">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-muted" />
              {blocker}
            </p>
          ) : null}

          <Button
            variant="primary"
            size="lg"
            className="mt-5 w-full"
            disabled={blocker !== null || stage !== "idle"}
            onClick={() => void pay()}
          >
            {stage === "idle" ? <LockIcon className="size-4" /> : <Spinner className="size-4 border-bg/30 border-t-bg" />}
            {stage === "paying"
              ? "Opening Razorpay…"
              : stage === "confirming"
                ? "Confirming payment…"
                : `Pay ${price ? formatMoney(price.amount, price.currency) : ""}`}
          </Button>

          <p className="mt-4 text-[12px] leading-relaxed text-faint">
            Payments are handled by Razorpay; PostOS never sees your card or UPI details. Plans are prepaid and don’t renew
            automatically.
          </p>
          {billing.testMode ? (
            <p className="mt-3 flex gap-2 text-[12px] leading-relaxed text-muted">
              <FlaskConicalIcon className="mt-0.5 size-3.5 shrink-0 text-warn" />
              <span>
                Test mode: no real money moves. Pay with UPI ID <code className="text-fg-soft">success@razorpay</code> or a
                Razorpay test card.
              </span>
            </p>
          ) : null}
        </aside>
      </div>
    </>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-fg">{value}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] border border-edge bg-card p-6">
      <h3 className="mb-4 text-[17px] tracking-[0.02em] text-fg">{title}</h3>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

function Success({ billing, paymentId }: { billing: Billing; paymentId: string }) {
  return (
    <div className="animate-rise-in mx-auto mt-10 max-w-md rounded-[22px] border border-edge bg-card p-8 text-center">
      <CircleCheckIcon className="mx-auto size-10 text-ok" strokeWidth={1.6} />
      <h2 className="mt-4 text-[22px] tracking-[0.01em] text-fg">You’re on {PLAN_NAMES[billing.plan]}</h2>
      <p className="mt-2 text-[14px] text-muted">
        {billing.renewsAt ? `Paid through ${day(new Date(billing.renewsAt))}. ` : ""}
        Payment ID <span className="text-fg-soft">{paymentId}</span>.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <ButtonLink href="/create" variant="primary">
          Start a campaign
        </ButtonLink>
        <ButtonLink href="/upgrade" variant="secondary">
          Back to plans
        </ButtonLink>
      </div>
    </div>
  )
}
