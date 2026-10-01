import { get, post } from "../client"
import type { Billing, Checkout, CheckoutInput, ConfirmPaymentInput } from "../types"

export const billingApi = {
  get: (workspaceId: string) => get<Billing>(`/workspaces/${workspaceId}/billing`),
  checkout: (workspaceId: string, input: CheckoutInput) => post<Checkout>(`/workspaces/${workspaceId}/billing/checkout`, input),
  confirm: (workspaceId: string, input: ConfirmPaymentInput) =>
    post<Billing>(`/workspaces/${workspaceId}/billing/confirm`, input),
}
