"use client"

import * as React from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"

import { useStore } from "@/lib/store"
import { PageLoader } from "@/components/ui/loader"

/**
 * Where the API's OAuth callbacks land. Switch to the brand the account was
 * linked for, then show /connections with the result in the query string.
 */
function OAuthReturn() {
  const router = useRouter()
  const params = useSearchParams()
  const { workspaceId, clientId } = useParams<{ workspaceId: string; clientId: string }>()
  const setScope = useStore((state) => state.setScope)

  React.useEffect(() => {
    setScope({ workspaceId, clientId })
    router.replace(`/connections?${params.toString()}`)
  }, [workspaceId, clientId, params, router, setScope])

  return <PageLoader label="Finishing the connection" />
}

export default function OAuthReturnPage() {
  return (
    <React.Suspense>
      <OAuthReturn />
    </React.Suspense>
  )
}
