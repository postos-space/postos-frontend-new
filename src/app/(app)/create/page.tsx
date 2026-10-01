"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"

import { ChatView } from "@/components/campaign/chat-view"

function CreateView() {
  const params = useSearchParams()
  // A playbook can preset the brief; the media library can preset an image.
  return <ChatView initialPrompt={params.get("prompt") ?? ""} initialMediaIds={params.getAll("media")} />
}

export default function CreatePage() {
  return (
    <React.Suspense>
      <CreateView />
    </React.Suspense>
  )
}
