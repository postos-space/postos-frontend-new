"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScope } from "../scope-context"
import { postsApi } from "../services"

/** The brand's posts, newest first (the API caps a page at 100). */
export function usePosts() {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.postList(scope),
    queryFn: () => postsApi.list(scope, { limit: 100 }).then((page) => page.items),
  })
}

export function usePost(postId: string | undefined) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.post(scope, postId ?? ""),
    queryFn: () => postsApi.get(scope, postId!),
    enabled: !!postId,
  })
}

export function usePostPreview(postId: string | undefined) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.postPreview(scope, postId ?? ""),
    queryFn: () => postsApi.preview(scope, postId!),
    enabled: !!postId,
  })
}

/** Post mutations refresh posts and conversations (which embed post status). */
function usePostMutation<TVariables, TResult>(run: (variables: TVariables) => Promise<TResult>) {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.posts(scope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.conversations(scope) }),
      ]),
  })
}

export function usePublishPost() {
  const scope = useScope()
  return usePostMutation((postId: string) => postsApi.publish(scope, postId))
}

export function useSchedulePost() {
  const scope = useScope()
  return usePostMutation(({ postId, scheduledAt }: { postId: string; scheduledAt: string }) =>
    postsApi.schedule(scope, postId, scheduledAt),
  )
}

export function useUnschedulePost() {
  const scope = useScope()
  return usePostMutation((postId: string) => postsApi.unschedule(scope, postId))
}

export function useCancelPost() {
  const scope = useScope()
  return usePostMutation((postId: string) => postsApi.cancel(scope, postId))
}
