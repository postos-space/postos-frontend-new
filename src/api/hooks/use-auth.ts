"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStore } from "@/lib/store"
import { queryKeys } from "../query-keys"
import { authApi } from "../services"
import type { LoginInput, SignupInput } from "../types"

/** The signed-in user and their workspaces; errors with 401 when signed out. */
export function useSession({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: authApi.me,
    retry: false,
    staleTime: 5 * 60_000,
    enabled,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: (session) => queryClient.setQueryData(queryKeys.session, session),
  })
}

export function useSignup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SignupInput) => authApi.signup(input),
    onSuccess: (session) => queryClient.setQueryData(queryKeys.session, session),
  })
}

/** Revokes the session, then drops every cached query and the saved scope. */
export function useLogout() {
  const queryClient = useQueryClient()
  const reset = useStore((state) => state.reset)
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      reset()
      queryClient.clear()
    },
  })
}
