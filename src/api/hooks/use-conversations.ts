"use client"

import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScope } from "../scope-context"
import { conversationsApi } from "../services"
import type { SendMessageInput } from "../types"

export function useConversations() {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.conversationList(scope),
    queryFn: () => conversationsApi.list(scope, { limit: 100 }).then((page) => page.items),
  })
}

export function useConversation(conversationId: string | undefined) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.conversation(scope, conversationId ?? ""),
    queryFn: () => conversationsApi.get(scope, conversationId!, { limit: 100 }),
    enabled: !!conversationId,
  })
}

export function useCreateConversation() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (title?: string) => conversationsApi.create(scope, title),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.conversationList(scope) }),
  })
}

export function useDeleteConversation() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (conversationId: string) => conversationsApi.remove(scope, conversationId),
    onSuccess: (_, conversationId) => {
      queryClient.removeQueries({ queryKey: queryKeys.conversation(scope, conversationId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversationList(scope) })
    },
  })
}

const SEND_KEY = ["send-message"] as const

type SendVariables = SendMessageInput & { conversationId: string }

/**
 * Sends a message to the publisher agent. The request can run for a while;
 * the cache is refreshed from the hook-level callbacks so they still fire if
 * the page that sent it unmounted (e.g. /create → /campaigns/<id>).
 */
export function useSendMessage() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: SEND_KEY,
    mutationFn: ({ conversationId, ...input }: SendVariables) => conversationsApi.send(scope, conversationId, input),
    onSettled: (_, __, { conversationId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.conversation(scope, conversationId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.conversationList(scope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.posts(scope) }),
      ]),
  })
}

export type MessageSend = SendVariables & {
  status: "idle" | "pending" | "success" | "error"
  error: unknown
  submittedAt: number
}

/** Messages sent to this conversation in this session, oldest first, with their status. */
export function useMessageSends(conversationId: string | undefined) {
  return useMutationState({
    filters: { mutationKey: SEND_KEY },
    select: (mutation): MessageSend => ({
      ...(mutation.state.variables as SendVariables),
      status: mutation.state.status,
      error: mutation.state.error,
      submittedAt: mutation.state.submittedAt,
    }),
  }).filter((send) => !!conversationId && send.conversationId === conversationId)
}
