"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScopeContext } from "../scope-context"
import { billingApi } from "../services"
import type { CheckoutInput, ConfirmPaymentInput } from "../types"

export function useBilling() {
  const { workspace } = useScopeContext()
  return useQuery({
    queryKey: queryKeys.billing(workspace.id),
    queryFn: () => billingApi.get(workspace.id),
  })
}

/** Creates the Razorpay order; the caller opens Checkout with the result. */
export function useStartCheckout() {
  const { workspace } = useScopeContext()
  return useMutation({
    mutationFn: (input: CheckoutInput) => billingApi.checkout(workspace.id, input),
  })
}

export function useConfirmPayment() {
  const { workspace } = useScopeContext()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ConfirmPaymentInput) => billingApi.confirm(workspace.id, input),
    onSuccess: (billing) => queryClient.setQueryData(queryKeys.billing(workspace.id), billing),
  })
}
