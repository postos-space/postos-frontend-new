"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { Dialog } from "@base-ui/react/dialog"
import { Toaster } from "sonner"

import { ApiError } from "@/api/client"
import { useSession } from "@/api/hooks/use-auth"
import { useClients } from "@/api/hooks/use-clients"
import { ScopeProvider, type ScopeValue } from "@/api/scope-context"
import { useHydrated } from "@/hooks/use-hydrated"
import { cn } from "@/lib/cn"
import { useStore } from "@/lib/store"
import { BrandOnboarding } from "@/components/brand/brand-onboarding"
import { ErrorState, PageLoader } from "@/components/ui/loader"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Sidebar } from "@/components/shell/sidebar"
import { TopBar } from "@/components/shell/topbar"

/**
 * Remount (and fade up) per section. /create and /campaigns/<id> share a key:
 * the create view rewrites its URL to the campaign on first send.
 */
function sectionKey(pathname: string) {
  const [, section, id] = pathname.split("/")
  if (section === "create" || (section === "campaigns" && id)) return "chat"
  return section
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  const hydrated = useHydrated()
  const router = useRouter()
  const session = useSession()
  const storedWorkspaceId = useStore((state) => state.workspaceId)
  const storedClientId = useStore((state) => state.clientId)
  const setScope = useStore((state) => state.setScope)
  const setConnectPrompt = useStore((state) => state.setConnectPrompt)

  const workspaces = session.data?.workspaces
  const workspace = workspaces?.find((item) => item.id === storedWorkspaceId) ?? workspaces?.[0]
  const clients = useClients(workspace?.id)
  const active = clients.data?.filter((client) => !client.archivedAt)
  const client = active?.find((item) => item.id === storedClientId) ?? active?.[0]

  const signedOut = session.error instanceof ApiError && session.error.status === 401

  // Signed out: back to the auth screens.
  React.useEffect(() => {
    if (signedOut) router.replace("/login")
  }, [signedOut, router])

  // Remember what we resolved, so the next visit opens the same brand.
  React.useEffect(() => {
    if (!hydrated || !workspace) return
    if (workspace.id !== storedWorkspaceId || (client && client.id !== storedClientId)) {
      setScope({ workspaceId: workspace.id, clientId: client?.id ?? storedClientId })
    }
  }, [hydrated, workspace, client, storedWorkspaceId, storedClientId, setScope])

  const value = React.useMemo<ScopeValue | null>(
    () =>
      session.data && workspace && client && clients.data
        ? {
            user: session.data.user,
            workspace,
            workspaces: session.data.workspaces,
            client,
            clients: clients.data,
            scope: { workspaceId: workspace.id, clientId: client.id },
          }
        : null,
    [session.data, workspace, client, clients.data],
  )

  let body: React.ReactNode
  if (!hydrated || session.isPending || signedOut) {
    body = <PageLoader />
  } else if (session.isError) {
    body = <ErrorState error={session.error} title="Couldn’t load your session" onRetry={() => session.refetch()} />
  } else if (!workspace) {
    body = <ErrorState error={new Error("This account has no workspace yet.")} title="No workspace" />
  } else if (clients.isPending) {
    body = <PageLoader label="Loading your workspace" />
  } else if (clients.isError) {
    body = <ErrorState error={clients.error} title="Couldn’t load your brands" onRetry={() => clients.refetch()} />
  } else if (!value) {
    body = (
      <BrandOnboarding
        workspaceId={workspace.id}
        onCreated={(created) => {
          // Next: connect channels, before the first brief.
          setScope({ workspaceId: workspace.id, clientId: created.id })
          setConnectPrompt(created.id)
          router.push("/connections")
        }}
      />
    )
  } else {
    body = (
      <ScopeProvider value={value}>
        <Shell key={value.client.id}>{children}</Shell>
      </ScopeProvider>
    )
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-bg text-fg [color-scheme:dark]">
      {body}
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--app-raised)",
            border: "1px solid var(--app-edge-strong)",
            color: "var(--app-fg)",
            borderRadius: "14px",
          },
        }}
      />
    </div>
  )
}

/** Sidebar, top bar and the routed page, for a loaded workspace and brand. */
function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [navOpen, setNavOpen] = React.useState(false)

  // ⌘K / Ctrl+K starts a new campaign from anywhere.
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        router.push("/create")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [router])

  return (
    <TooltipProvider delay={250}>
      <div className="hidden md:block">
        <Sidebar />
      </div>

      <Dialog.Root open={navOpen} onOpenChange={setNavOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/60 transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 md:hidden" />
          <Dialog.Popup className="fixed inset-y-0 left-0 z-50 border-r border-edge shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full md:hidden">
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Sidebar forceExpanded onNavigate={() => setNavOpen(false)} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col bg-bg text-fg transition-colors duration-300",
          pathname.startsWith("/schedule") && "surface-cream",
        )}
      >
        <TopBar onOpenNav={() => setNavOpen(true)} />
        <main key={sectionKey(pathname)} className="animate-rise-in scroll-slim min-h-0 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </TooltipProvider>
  )
}
