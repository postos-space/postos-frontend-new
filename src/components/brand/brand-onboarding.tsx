"use client"

import * as React from "react"
import Image from "next/image"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useCreateClient } from "@/api/hooks/use-clients"
import { clientsApi } from "@/api/services"
import type { Client } from "@/api/types"
import { TONE_PRESETS } from "@/lib/platforms"
import { ChipSelect, Field, Input, Textarea } from "@/components/ui/field"
import { Spinner } from "@/components/ui/loader"
import Stepper, { Step } from "@/components/reactbits/Stepper"
import { TimezoneSelect, browserTimezone } from "./create-brand"

type Form = {
  name: string
  website: string
  description: string
  industry: string
  audience: string
  tones: string[]
  timezone: string
}

function StepTitle({ title, body }: { title: string; body: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-[20px] tracking-[0.01em] text-fg">{title}</h2>
      <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{body}</p>
    </div>
  )
}

/**
 * Shown after sign-up until the workspace has its first brand: a short stepper
 * that creates the brand (API client) and seeds its brand profile.
 */
export function BrandOnboarding({ workspaceId, onCreated }: { workspaceId: string; onCreated: (client: Client) => void }) {
  const create = useCreateClient(workspaceId)
  const [step, setStep] = React.useState(1)
  const [saving, setSaving] = React.useState(false)
  const [form, setForm] = React.useState<Form>({
    name: "",
    website: "",
    description: "",
    industry: "",
    audience: "",
    tones: [],
    timezone: browserTimezone(),
  })
  const patch = (next: Partial<Form>) => setForm((current) => ({ ...current, ...next }))
  const named = form.name.trim().length > 0

  /** Create the brand, then its profile. Returning false keeps the stepper open. */
  const finish = async () => {
    if (!named) {
      toast.error("The brand needs a name")
      return false
    }
    setSaving(true)
    try {
      const client = await create.mutateAsync({
        name: form.name.trim(),
        website: form.website.trim() || undefined,
        description: form.description.trim() || undefined,
        timezone: form.timezone,
      })
      const profile = {
        industry: form.industry.trim() || undefined,
        audience: form.audience.trim() || undefined,
        tone: form.tones.length ? form.tones.join(", ") : undefined,
      }
      if (Object.values(profile).some(Boolean)) {
        // The brand already exists at this point; a profile hiccup shouldn't block onboarding.
        await clientsApi
          .saveBrandProfile({ workspaceId, clientId: client.id }, profile)
          .catch((error: unknown) =>
            toast.warning("Brand created, but its voice wasn’t saved", {
              description: `${errorMessage(error)} — add it in Brandkit.`,
            }),
          )
      }
      toast.success(`${client.name} is ready`)
      onCreated(client)
      return true
    } catch (error) {
      toast.error("Couldn’t create the brand", { description: errorMessage(error) })
      return false
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-10">
      <div className="animate-rise-in flex flex-col items-center text-center">
        <Image src="/short-logo.png" alt="" width={564} height={564} className="size-10" />
        <h1 className="mt-4 text-[24px] tracking-[0.01em] text-fg">Set up your first brand</h1>
        <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-muted">
          Campaigns, channels and schedules all belong to a brand. It takes a minute — you can change everything later.
        </p>
      </div>

      <Stepper
        className="w-full max-w-xl flex-none aspect-auto!"
        stepCircleContainerClassName="bg-card max-w-xl!"
        style={{ "--border-primary": "var(--app-edge-strong)" } as React.CSSProperties}
        accentColor="#8d80ff"
        onStepChange={setStep}
        onFinalStepCompleted={finish}
        disableStepIndicators={!named || saving}
        backButtonText="Back"
        nextButtonText="Continue"
        completeButtonText={
          saving ? (
            <>
              <Spinner className="size-3.5 border-white/30 border-t-white" />
              Creating…
            </>
          ) : (
            "Create brand"
          )
        }
        backButtonProps={{ disabled: saving }}
        nextButtonProps={{ disabled: saving || (step === 1 && !named) }}
      >
        <Step>
          <StepTitle title="What’s the brand called?" body="The agent writes on its behalf, so use the name people know." />
          <div className="flex flex-col gap-4 text-left">
            <Field label="Brand name" htmlFor="onboard-name">
              <Input
                id="onboard-name"
                autoFocus
                maxLength={100}
                value={form.name}
                onChange={(event) => patch({ name: event.target.value })}
                placeholder="Acme Inc."
              />
            </Field>
            <Field label="Website" hint="Optional" htmlFor="onboard-site">
              <Input
                id="onboard-site"
                type="url"
                value={form.website}
                onChange={(event) => patch({ website: event.target.value })}
                placeholder="https://example.com"
              />
            </Field>
          </div>
        </Step>

        <Step>
          <StepTitle title="What do they do?" body="A sentence or two is plenty — it becomes the agent’s context for every draft." />
          <div className="flex flex-col gap-4 text-left">
            <Field label="Industry" hint="Optional" htmlFor="onboard-industry">
              <Input
                id="onboard-industry"
                maxLength={200}
                value={form.industry}
                onChange={(event) => patch({ industry: event.target.value })}
                placeholder="Specialty coffee, B2B analytics…"
              />
            </Field>
            <Field label="One-liner" hint="Optional" htmlFor="onboard-description">
              <Textarea
                id="onboard-description"
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={(event) => patch({ description: event.target.value })}
                placeholder="What the brand does, for whom, and why it’s different."
              />
            </Field>
          </div>
        </Step>

        <Step>
          <StepTitle title="Who’s it for, and how should it sound?" body="Pick up to three tones; the agent blends them." />
          <div className="flex flex-col gap-4 text-left">
            <Field label="Audience" hint="Optional" htmlFor="onboard-audience">
              <Textarea
                id="onboard-audience"
                rows={2}
                maxLength={500}
                value={form.audience}
                onChange={(event) => patch({ audience: event.target.value })}
                placeholder="Product and growth leads at B2B SaaS companies"
              />
            </Field>
            <Field label="Tone">
              <ChipSelect options={TONE_PRESETS} value={form.tones} onChange={(tones) => patch({ tones })} max={3} />
            </Field>
          </div>
        </Step>

        <Step>
          <StepTitle title="Where are you posting from?" body="Schedules and suggested times use this timezone." />
          <div className="flex flex-col gap-4 text-left">
            <Field label="Timezone" htmlFor="onboard-tz">
              <TimezoneSelect id="onboard-tz" value={form.timezone} onChange={(timezone) => patch({ timezone })} />
            </Field>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-2xl bg-panel px-4 py-3 text-[13px]">
              <dt className="text-faint">Brand</dt>
              <dd className="truncate text-fg">{form.name.trim() || "—"}</dd>
              <dt className="text-faint">Industry</dt>
              <dd className="truncate text-fg-soft">{form.industry.trim() || "—"}</dd>
              <dt className="text-faint">Tone</dt>
              <dd className="truncate text-fg-soft">{form.tones.join(", ") || "—"}</dd>
            </dl>
          </div>
        </Step>
      </Stepper>
    </div>
  )
}
