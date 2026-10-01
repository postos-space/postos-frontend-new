import type { Checkout, ConfirmPaymentInput } from "@/api/types"

export const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js"

type SuccessResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
type FailureResponse = { error?: { description?: string; reason?: string } }

type RazorpayOptions = {
  key: string
  order_id: string
  amount: number
  currency: string
  name: string
  description: string
  prefill: { name: string; email: string }
  theme: { color: string }
  handler: (response: SuccessResponse) => void
  modal: { ondismiss: () => void; confirm_close: boolean }
}

type RazorpayInstance = {
  open: () => void
  on: (event: "payment.failed", callback: (response: FailureResponse) => void) => void
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance
  }
}

let loading: Promise<void> | null = null

/** Loads Razorpay Checkout once per page; a failed load can be retried. */
export function loadRazorpay(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Checkout needs a browser"))
  if (window.Razorpay) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = CHECKOUT_SCRIPT
    script.async = true
    script.onload = () => (window.Razorpay ? resolve() : reject(new Error("Razorpay Checkout didn’t load")))
    script.onerror = () => {
      script.remove()
      reject(new Error("Couldn’t load Razorpay Checkout. Check your connection or ad blocker."))
    }
    document.head.appendChild(script)
  }).catch((error: unknown) => {
    loading = null
    throw error
  })
  return loading
}

/**
 * Opens Checkout for a server-created order. Resolves with what the API needs
 * to verify the payment, or null if the buyer closed the window. A failed
 * attempt keeps Checkout open for a retry, so it's reported, not resolved.
 */
export async function openCheckout(
  checkout: Checkout,
  { onFailedAttempt }: { onFailedAttempt?: (reason: string) => void } = {},
): Promise<ConfirmPaymentInput | null> {
  await loadRazorpay()
  const Razorpay = window.Razorpay!
  return new Promise((resolve) => {
    const instance = new Razorpay({
      key: checkout.keyId,
      order_id: checkout.orderId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: "PostOS",
      description: checkout.description,
      prefill: checkout.prefill,
      theme: { color: "#5847f5" },
      handler: (response) =>
        resolve({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        }),
      modal: { ondismiss: () => resolve(null), confirm_close: true },
    })
    instance.on("payment.failed", (response) =>
      onFailedAttempt?.(response.error?.description ?? response.error?.reason ?? "The payment didn’t go through"),
    )
    instance.open()
  })
}
