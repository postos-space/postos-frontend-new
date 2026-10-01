"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScope } from "../scope-context"
import { socialAccountsApi, type ConnectablePlatform } from "../services"

export function useSocialAccounts() {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.socialAccounts(scope),
    queryFn: () => socialAccountsApi.list(scope),
  })
}

/** Gets the provider's consent URL and sends the browser there. */
export function useConnectSocial() {
  const scope = useScope()
  return useMutation({
    mutationFn: (platform: ConnectablePlatform) => socialAccountsApi.authorize(scope, platform),
    onSuccess: ({ url }) => window.location.assign(url),
  })
}

export function useDisconnectSocial() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (socialAccountId: string) => socialAccountsApi.disconnect(scope, socialAccountId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.socialAccounts(scope) }),
  })
}

/** Pages available after the Facebook consent step (`?facebook=select_page`). */
export function useFacebookPages(enabled: boolean) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.facebookPages(scope),
    queryFn: () => socialAccountsApi.facebookPages(scope),
    enabled,
    retry: false,
  })
}

export function useConnectFacebookPage() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (pageId: string) => socialAccountsApi.connectFacebookPage(scope, pageId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.socialAccounts(scope) }),
  })
}
