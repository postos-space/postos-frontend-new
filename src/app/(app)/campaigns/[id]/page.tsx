"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { FolderSearchIcon } from "lucide-react"

import { ApiError } from "@/api/client"
import { useConversation } from "@/api/hooks/use-conversations"
import { ButtonLink } from "@/components/ui/button"
import { ChatView } from "@/components/campaign/chat-view"

export default function CampaignPage() {
  const { id } = useParams<{ id: string }>()
  const conversation = useConversation(id)

  if (conversation.error instanceof ApiError && conversation.error.status === 404) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <FolderSearchIcon className="size-8 text-faint" />
        <div>
          <p className="text-[16px] text-fg">This campaign doesn’t exist</p>
          <p className="mt-1 text-[13.5px] text-muted">It may have been deleted, or it belongs to another brand.</p>
        </div>
        <ButtonLink href="/campaigns" variant="secondary" size="sm">
          All campaigns
        </ButtonLink>
      </div>
    )
  }

  return <ChatView key={id} conversationId={id} />
}
