"use client"

import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScope } from "../scope-context"
import { mediaApi } from "../services"
import type { Media } from "../types"

/** The brand's media library, a page at a time. */
export function useMediaLibrary() {
  const scope = useScope()
  return useInfiniteQuery({
    queryKey: queryKeys.mediaList(scope),
    queryFn: ({ pageParam }) => mediaApi.list(scope, { cursor: pageParam, limit: 40 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    select: (data) => data.pages.flatMap((page) => page.items),
  })
}

export function useMediaItem(mediaId: string | undefined) {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.mediaItem(scope, mediaId ?? ""),
    queryFn: () => mediaApi.get(scope, mediaId!),
    enabled: !!mediaId,
    // Preview URLs are presigned and expire; refetch well before they do.
    staleTime: 5 * 60_000,
  })
}

/**
 * A preview URL for a library item. List responses don't presign previews, so
 * a READY item without one is fetched on its own.
 */
export function useMediaPreviewUrl(media: Pick<Media, "id" | "status" | "previewUrl">) {
  const item = useMediaItem(media.status === "READY" && !media.previewUrl ? media.id : undefined)
  return { url: media.previewUrl ?? item.data?.previewUrl ?? null, loading: item.isLoading }
}

/** Several media items at once, e.g. the images attached to a post variant. */
export function useMediaItems(mediaIds: string[]) {
  const scope = useScope()
  return useQueries({
    queries: mediaIds.map((mediaId) => ({
      queryKey: queryKeys.mediaItem(scope, mediaId),
      queryFn: () => mediaApi.get(scope, mediaId),
      staleTime: 5 * 60_000,
    })),
  })
}

export function useUploadMedia() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress?: (fraction: number) => void }) =>
      mediaApi.upload(scope, file, onProgress),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.media(scope) }),
  })
}

export function useDeleteMedia() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (mediaId: string) => mediaApi.remove(scope, mediaId),
    onSuccess: (_, mediaId) => {
      // The deleted item can only 404 now: mark it stale for the next visit, but
      // don't refetch it while its preview is still open and closing.
      void queryClient.invalidateQueries({ queryKey: queryKeys.mediaItem(scope, mediaId), refetchType: "none" })
      return queryClient.invalidateQueries({ queryKey: queryKeys.mediaList(scope) })
    },
  })
}
