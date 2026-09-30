"use client"

import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useCancelPost, usePublishPost, useSchedulePost, useUnschedulePost } from "@/api/hooks/use-posts"
import type { PublishResponse } from "@/api/types"
import { scheduleLabel } from "@/lib/format"
import { PLATFORMS, platformId } from "@/lib/platforms"

const names = (items: { platform: Parameters<typeof platformId>[0] }[]) =>
  items.map((item) => PLATFORMS[platformId(item.platform)].name).join(", ")

function reportPublish(result: PublishResponse) {
  if (result.published.length && !result.failed.length && !result.needsReview.length) {
    toast.success(`Posted to ${names(result.published)}`)
    return
  }
  if (result.published.length) toast.success(`Posted to ${names(result.published)}`)
  for (const item of result.failed) {
    toast.error(`Couldn’t post to ${PLATFORMS[platformId(item.platform)].name}`, { description: item.reason })
  }
  for (const item of result.needsReview) {
    toast.warning(`${PLATFORMS[platformId(item.platform)].name} needs a look`, { description: item.reason })
  }
}

/** Publish / schedule / unschedule / cancel with the toasts every surface shares. */
export function usePostActions() {
  const publish = usePublishPost()
  const schedule = useSchedulePost()
  const unschedule = useUnschedulePost()
  const cancel = useCancelPost()

  return {
    publish: (postId: string) =>
      publish.mutate(postId, {
        onSuccess: reportPublish,
        onError: (error) => toast.error("Couldn’t publish", { description: errorMessage(error) }),
      }),
    schedule: (postId: string, scheduledAt: string, { quiet = false } = {}) =>
      schedule.mutateAsync({ postId, scheduledAt }).then(
        (result) => {
          if (!quiet) {
            toast.success(`Scheduled for ${scheduleLabel(result.scheduledAt)}`, {
              description: result.warnings.map((warning) => warning.message).join(" ") || result.timezone,
            })
          }
          return result
        },
        (error: unknown) => {
          toast.error("Couldn’t schedule", { description: errorMessage(error) })
          return null
        },
      ),
    unschedule: (postId: string) =>
      unschedule.mutate(postId, {
        onSuccess: () => toast.success("Moved back to drafts"),
        onError: (error) => toast.error("Couldn’t unschedule", { description: errorMessage(error) }),
      }),
    cancel: (postId: string) =>
      cancel.mutate(postId, {
        onSuccess: () => toast.success("Post cancelled"),
        onError: (error) => toast.error("Couldn’t cancel", { description: errorMessage(error) }),
      }),
    /** Which post each action is currently running for. */
    pending: {
      publish: publish.isPending ? publish.variables : undefined,
      schedule: schedule.isPending ? schedule.variables?.postId : undefined,
      unschedule: unschedule.isPending ? unschedule.variables : undefined,
      cancel: cancel.isPending ? cancel.variables : undefined,
    },
  }
}
