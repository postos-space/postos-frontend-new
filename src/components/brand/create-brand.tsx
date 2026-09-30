"use client"

import * as React from "react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useCreateClient } from "@/api/hooks/use-clients"
import type { Client } from "@/api/types"
import { Button } from "@/components/ui/button"
import { Field, Input, Textarea } from "@/components/ui/field"
import { Spinner } from "@/components/ui/loader"

export function browserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

export function timezoneOptions(current?: string) {
  let zones: string[] = []
  try {
    zones = Intl.supportedValuesOf("timeZone")
  } catch {
    zones = ["UTC"]
  }
  return [...new Set([current, browserTimezone(), ...zones].filter(Boolean) as string[])]
}

export function TimezoneSelect({
  id,
  value,
  onChange,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
}) {
  const zones = React.useMemo(() => timezoneOptions(value), [value])
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-xl border border-edge bg-panel px-3 text-[14px] text-fg outline-none focus:border-accent/60"
    >
      {zones.map((zone) => (
        <option key={zone} value={zone}>
          {zone.replaceAll("_", " ")}
        </option>
      ))}
    </select>
  )
}

/** Name, website and timezone for a new brand (an API "client"). */
export function CreateBrandForm({
  workspaceId,
  onCreated,
  submitLabel = "Create brand",
}: {
  workspaceId: string
  onCreated?: (client: Client) => void
  submitLabel?: string
}) {
  const create = useCreateClient(workspaceId)
  const [name, setName] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [timezone, setTimezone] = React.useState(browserTimezone)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    create.mutate(
      {
        name: name.trim(),
        website: website.trim() || undefined,
        description: description.trim() || undefined,
        timezone,
      },
      {
        onSuccess: (client) => {
          toast.success(`${client.name} is ready`)
          onCreated?.(client)
        },
        onError: (error) => toast.error("Couldn’t create the brand", { description: errorMessage(error) }),
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Brand name" htmlFor="brand-new-name">
        <Input id="brand-new-name" autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Acme Inc." />
      </Field>
      <Field label="Website" hint="Optional" htmlFor="brand-new-site">
        <Input id="brand-new-site" type="url" value={website} onChange={(event) => setWebsite(event.target.value)} placeholder="https://example.com" />
      </Field>
      <Field label="What they do" hint="Optional" htmlFor="brand-new-description">
        <Textarea id="brand-new-description" rows={2} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <Field label="Timezone" hint="Schedules are shown in it" htmlFor="brand-new-tz">
        <TimezoneSelect id="brand-new-tz" value={timezone} onChange={setTimezone} />
      </Field>
      <Button type="submit" variant="primary" disabled={!name.trim() || create.isPending} className="mt-1">
        {create.isPending ? <Spinner className="size-3.5 border-bg/30 border-t-bg" /> : null}
        {create.isPending ? "Creating…" : submitLabel}
      </Button>
    </form>
  )
}
