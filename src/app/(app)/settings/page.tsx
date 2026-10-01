"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArchiveIcon, ArchiveRestoreIcon, CheckIcon, LogOutIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useLogout } from "@/api/hooks/use-auth"
import { useSetClientArchived } from "@/api/hooks/use-clients"
import { useRenameWorkspace, useWorkspace, useWorkspaceMembers } from "@/api/hooks/use-workspace"
import { useScopeContext } from "@/api/scope-context"
import { initials } from "@/lib/format"
import { useStore } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/dialog"
import { Field, Input } from "@/components/ui/field"
import { ErrorState, Skeleton, Spinner } from "@/components/ui/loader"
import { TimeAgo } from "@/components/ui/time-ago"
import { CreateBrandForm } from "@/components/brand/create-brand"
import { PageContainer } from "@/components/home/section"

export default function SettingsPage() {
  const router = useRouter()
  const { user } = useScopeContext()
  const logout = useLogout()

  return (
    <PageContainer className="max-w-4xl">
      <Section title="Account">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="account-name">
            <Input id="account-name" value={user.name} readOnly className="text-muted" />
          </Field>
          <Field label="Email" htmlFor="account-email">
            <Input id="account-email" value={user.email} readOnly className="text-muted" />
          </Field>
        </div>
        <div>
          <Button
            variant="secondary"
            size="sm"
            disabled={logout.isPending}
            onClick={() => logout.mutate(undefined, { onSettled: () => router.replace("/login") })}
          >
            {logout.isPending ? <Spinner className="size-3.5" /> : <LogOutIcon className="size-3.5" />}
            {logout.isPending ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </Section>

      <WorkspaceSection />
      <BrandsSection />
    </PageContainer>
  )
}

function WorkspaceSection() {
  const { workspace: summary } = useScopeContext()
  const workspace = useWorkspace()
  const members = useWorkspaceMembers()
  const rename = useRenameWorkspace()
  const [name, setName] = React.useState<string | null>(null)
  const current = workspace.data?.name ?? summary.name
  const value = name ?? current
  const canEdit = summary.role === "OWNER" || summary.role === "ADMIN"

  const save = () => {
    if (!value.trim() || value.trim() === current) return
    rename.mutate(value.trim(), {
      onSuccess: () => {
        setName(null)
        toast.success("Workspace renamed")
      },
      onError: (error) => toast.error("Couldn’t rename the workspace", { description: errorMessage(error) }),
    })
  }

  return (
    <Section title="Workspace">
      <div className="flex items-end gap-3">
        <Field label="Workspace name" htmlFor="workspace-name" className="flex-1">
          <Input
            id="workspace-name"
            value={value}
            readOnly={!canEdit}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && save()}
          />
        </Field>
        {canEdit ? (
          <Button
            variant="primary"
            size="md"
            disabled={rename.isPending || !value.trim() || value.trim() === current}
            onClick={save}
          >
            {rename.isPending ? <Spinner className="size-3.5 border-bg/30 border-t-bg" /> : null}
            {rename.isPending ? "Saving…" : "Save"}
          </Button>
        ) : null}
      </div>

      <div>
        <p className="mb-2 text-[13px] text-fg-soft">Members</p>
        {members.isPending ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>
        ) : members.isError ? (
          <ErrorState error={members.error} title="Couldn’t load members" onRetry={() => members.refetch()} className="py-6" />
        ) : (
          <ul className="flex flex-col gap-1.5">
            {members.data.map((member) => (
              <li key={member.id} className="flex items-center gap-3 rounded-xl bg-panel px-3 py-2.5">
                <span className="flex size-8 items-center justify-center rounded-full bg-hover text-[12px] text-fg">
                  {initials(member.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] text-fg">{member.name}</span>
                  <span className="block truncate text-[12px] text-muted">{member.email}</span>
                </span>
                <span className="rounded-full bg-edge px-2 py-0.5 text-[11px] text-fg-soft lowercase">{member.role}</span>
                <span className="hidden text-[12px] text-faint sm:inline">joined <TimeAgo iso={member.joinedAt} /></span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  )
}

function BrandsSection() {
  const router = useRouter()
  const { workspace, client: active, clients } = useScopeContext()
  const setScope = useStore((state) => state.setScope)
  const setArchived = useSetClientArchived()
  const [creating, setCreating] = React.useState(false)
  const sorted = [...clients].sort((a, b) => Number(!!a.archivedAt) - Number(!!b.archivedAt) || a.name.localeCompare(b.name))

  return (
    <Section title="Brands" id="brands">
      <p className="-mt-2 text-[13.5px] text-muted">
        Each brand has its own channels, campaigns, schedule and media. Switch brands from the sidebar menu.
      </p>
      <ul className="flex flex-col gap-1.5">
        {sorted.map((client) => {
          const isActive = client.id === active.id
          const busy = setArchived.isPending && setArchived.variables?.client.id === client.id
          return (
            <li key={client.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-panel px-3 py-2.5">
              <span className="flex size-8 items-center justify-center rounded-[9px] bg-[linear-gradient(135deg,#f5d44a_0%,#8fe36a_45%,#58c7f5_100%)] text-[12px] font-semibold text-black">
                {initials(client.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[13.5px] text-fg">
                  <span className="truncate">{client.name}</span>
                  {isActive ? <CheckIcon className="size-3.5 text-accent" /> : null}
                  {client.archivedAt ? <span className="rounded-full bg-edge px-2 text-[11px] text-muted">archived</span> : null}
                </span>
                <span className="block truncate text-[12px] text-muted">
                  {client.website || client.timezone.replaceAll("_", " ")}
                </span>
              </span>
              {!isActive && !client.archivedAt ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setScope({ clientId: client.id })
                    router.push("/home")
                    toast.success(`Switched to ${client.name}`)
                  }}
                >
                  Switch
                </Button>
              ) : null}
              {!isActive ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    setArchived.mutate(
                      { client, input: !client.archivedAt },
                      {
                        onSuccess: () => toast.success(client.archivedAt ? `${client.name} restored` : `${client.name} archived`),
                        onError: (error) => toast.error("Couldn’t update the brand", { description: errorMessage(error) }),
                      },
                    )
                  }
                >
                  {busy ? (
                    <Spinner className="size-3.5" />
                  ) : client.archivedAt ? (
                    <ArchiveRestoreIcon className="size-3.5" />
                  ) : (
                    <ArchiveIcon className="size-3.5" />
                  )}
                  {client.archivedAt ? "Restore" : "Archive"}
                </Button>
              ) : null}
            </li>
          )
        })}
      </ul>
      <div>
        <Button size="sm" variant="secondary" onClick={() => setCreating(true)}>
          <PlusIcon className="size-3.5" />
          New brand
        </Button>
      </div>

      <Modal open={creating} onOpenChange={setCreating} title="New brand" description="It starts with no channels or campaigns.">
        <CreateBrandForm
          workspaceId={workspace.id}
          onCreated={(client) => {
            setCreating(false)
            setScope({ clientId: client.id })
            router.push("/brandkit")
          }}
        />
      </Modal>
    </Section>
  )
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-6 scroll-mt-4 rounded-[22px] border border-edge bg-card p-6 first:mt-2">
      <h2 className="mb-5 text-[17px] tracking-[0.02em] text-fg">{title}</h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  )
}
