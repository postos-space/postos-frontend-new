"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScope } from "../scope-context"
import { analyticsApi } from "../services"
import type { AnalyticsPostsQuery, AnalyticsRange } from "../types"

/**
 * Analytics are synced in the background (accounts daily, new posts hourly), so a
 * few minutes of client-side staleness costs nothing.
 */
const STALE_MS = 5 * 60_000

export function useAnalyticsAccounts() {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.analyticsAccounts(scope),
    queryFn: () => analyticsApi.accounts(scope),
    staleTime: STALE_MS,
  })
}

export function useAnalyticsOverview(accountId: string | undefined, range: AnalyticsRange) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.analyticsOverview(scope, accountId ?? "", range),
    queryFn: () => analyticsApi.overview(scope, accountId!, range),
    enabled: !!accountId,
    staleTime: STALE_MS,
    // Switching the range keeps the old numbers on screen until the new ones land.
    placeholderData: (previous) => (previous?.account.id === accountId ? previous : undefined),
  })
}

export function useAnalyticsPosts(accountId: string | undefined, query: AnalyticsPostsQuery) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.analyticsPosts(scope, accountId ?? "", query),
    queryFn: () => analyticsApi.posts(scope, accountId!, query),
    enabled: !!accountId,
    staleTime: STALE_MS,
    placeholderData: keepPreviousData,
  })
}

export function useAnalyticsPost(variantId: string | null) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.analyticsPost(scope, variantId ?? ""),
    queryFn: () => analyticsApi.post(scope, variantId!),
    enabled: !!variantId,
    staleTime: STALE_MS,
  })
}
