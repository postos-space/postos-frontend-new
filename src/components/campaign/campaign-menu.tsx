"use client"

import * as React from "react"
import { MoreHorizontalIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useDeleteConversation } from "@/api/hooks/use-conversations"
import { cn } from "@/lib/cn"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Spinner } from "@/components/ui/loader"

/** Actions for a campaign (conversation), with the delete confirmation. */
export function CampaignMenu({
  conversationId,
  title,
  onDeleted,
  className,
}: {
  conversationId: string
  title: string
  onDeleted?: () => void
  className?: string
}) {
  const remove = useDeleteConversation()
  const [deleting, setDeleting] = React.useState(false)

  return (
    <>
      <Menu>
        <MenuTrigger
          aria-label={`Actions for ${title}`}
          className={cn(
            "flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-fg data-[popup-open]:bg-hover data-[popup-open]:text-fg",
            className,
          )}
        >
          <MoreHorizontalIcon className="size-4" />
        </MenuTrigger>
        <MenuContent className="w-48">
          <MenuItem danger onClick={() => setDeleting(true)}>
            <Trash2Icon />
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>

      <Modal
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete “${title}”?`}
        description="The conversation is removed. Its posts — drafts, scheduled and published — are kept."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDeleting(false)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(conversationId, {
                  onSuccess: () => {
                    setDeleting(false)
                    toast.success("Campaign deleted")
                    onDeleted?.()
                  },
                  onError: (error) => toast.error("Couldn’t delete the campaign", { description: errorMessage(error) }),
                })
              }
            >
              {remove.isPending ? <Spinner className="size-3.5 border-bad/30 border-t-bad" /> : <Trash2Icon className="size-3.5" />}
              {remove.isPending ? "Deleting…" : "Delete campaign"}
            </Button>
          </>
        }
      />
    </>
  )
}
