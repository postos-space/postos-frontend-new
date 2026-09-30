"use client"

import * as React from "react"
import { CheckIcon, InfoIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useBrandProfile, useSaveBrandProfile, useUpdateClient } from "@/api/hooks/use-clients"
import { useScopeContext } from "@/api/scope-context"
import type { BrandProfile, Client } from "@/api/types"
import { TONE_PRESETS } from "@/lib/platforms"
import { Button } from "@/components/ui/button"
import { ChipSelect, Field, Input, TagInput, Textarea } from "@/components/ui/field"
import { ErrorState, Skeleton, Spinner } from "@/components/ui/loader"
import { TimezoneSelect } from "@/components/brand/create-brand"
import { PageContainer } from "@/components/home/section"

type Form = {
  name: string
  website: string
  oneLiner: string
  timezone: string
  industry: string
  audience: string
  story: string
  tones: string[]
  guidelines: string
  doList: string[]
  dontList: string[]
}

const splitTones = (tone: string | null) =>
  (tone ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

function toForm(client: Client, profile: BrandProfile | null): Form {
  return {
    name: client.name,
    website: client.website ?? "",
    oneLiner: client.description ?? "",
    timezone: client.timezone,
    industry: profile?.industry ?? "",
    audience: profile?.audience ?? "",
    story: profile?.description ?? "",
    tones: splitTones(profile?.tone ?? null),
    guidelines: profile?.guidelines ?? "",
    doList: profile?.doList ?? [],
    dontList: profile?.dontList ?? [],
  }
}

export default function BrandkitPage() {
  const { client } = useScopeContext()
  const profile = useBrandProfile()

  return (
    <PageContainer>
      <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
        Everything the agent knows about {client.name}. It reads this before drafting, so changes apply to the next post.
      </p>
      {profile.isPending ? (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-6">
            <Skeleton className="h-[300px] rounded-[22px]" />
            <Skeleton className="h-[220px] rounded-[22px]" />
            <Skeleton className="h-[360px] rounded-[22px]" />
          </div>
          <Skeleton className="h-[220px] rounded-[22px]" />
        </div>
      ) : profile.isError ? (
        <ErrorState error={profile.error} title="Couldn’t load the brand profile" onRetry={() => profile.refetch()} />
      ) : (
        <BrandForm key={client.id} client={client} profile={profile.data} />
      )}
    </PageContainer>
  )
}

function BrandForm({ client, profile }: { client: Client; profile: BrandProfile | null }) {
  const initial = React.useMemo(() => toForm(client, profile), [client, profile])
  const [form, setForm] = React.useState(initial)
  const updateClient = useUpdateClient()
  const saveProfile = useSaveBrandProfile()
  const saving = updateClient.isPending || saveProfile.isPending

  const patch = (next: Partial<Form>) => setForm((current) => ({ ...current, ...next }))
  const clientDirty =
    form.name !== initial.name ||
    form.website !== initial.website ||
    form.oneLiner !== initial.oneLiner ||
    form.timezone !== initial.timezone
  const profileDirty = JSON.stringify(
    [form.industry, form.audience, form.story, form.tones, form.guidelines, form.doList, form.dontList],
  ) !== JSON.stringify([initial.industry, initial.audience, initial.story, initial.tones, initial.guidelines, initial.doList, initial.dontList])
  const dirty = clientDirty || profileDirty

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("The brand needs a name")
      return
    }
    try {
      await Promise.all([
        clientDirty
          ? updateClient.mutateAsync({
              client,
              input: {
                name: form.name.trim(),
                // Empty strings, not undefined: the API skips undefined, so a cleared field would come back.
                website: form.website.trim(),
                description: form.oneLiner.trim(),
                timezone: form.timezone,
              },
            })
          : null,
        profileDirty
          ? saveProfile.mutateAsync({
              industry: form.industry.trim(),
              audience: form.audience.trim(),
              description: form.story.trim(),
              tone: form.tones.join(", "),
              guidelines: form.guidelines.trim(),
              doList: form.doList,
              dontList: form.dontList,
            })
          : null,
      ])
      toast.success("Brand saved")
    } catch (error) {
      toast.error("Couldn’t save the brand", { description: errorMessage(error) })
    }
  }

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-6">
        <Card title="Identity">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Brand name" htmlFor="brand-name">
              <Input id="brand-name" maxLength={100} value={form.name} onChange={(e) => patch({ name: e.target.value })} />
            </Field>
            <Field label="Website" htmlFor="brand-site">
              <Input id="brand-site" value={form.website} onChange={(e) => patch({ website: e.target.value })} placeholder="https://" />
            </Field>
          </div>
          <Field label="Industry" htmlFor="brand-industry">
            <Input id="brand-industry" maxLength={200} value={form.industry} onChange={(e) => patch({ industry: e.target.value })} />
          </Field>
          <Field label="One-liner" hint="What you do, in a sentence" htmlFor="brand-oneliner">
            <Textarea id="brand-oneliner" rows={2} maxLength={500} value={form.oneLiner} onChange={(e) => patch({ oneLiner: e.target.value })} />
          </Field>
          <Field label="Timezone" hint="Schedules are proposed in it" htmlFor="brand-tz">
            <TimezoneSelect id="brand-tz" value={form.timezone} onChange={(timezone) => patch({ timezone })} />
          </Field>
        </Card>

        <Card title="Audience & story">
          <Field label="Who you’re talking to" htmlFor="brand-audience">
            <Textarea id="brand-audience" rows={2} maxLength={500} value={form.audience} onChange={(e) => patch({ audience: e.target.value })} />
          </Field>
          <Field label="Background" hint="Products, proof points, what makes you different" htmlFor="brand-story">
            <Textarea id="brand-story" rows={4} maxLength={1000} value={form.story} onChange={(e) => patch({ story: e.target.value })} />
          </Field>
        </Card>

        <Card title="Voice">
          <Field label="Tone" hint="Up to three — the agent blends them">
            <ChipSelect
              options={[...new Set([...TONE_PRESETS, ...form.tones])]}
              value={form.tones}
              onChange={(tones) => patch({ tones })}
              max={3}
            />
          </Field>
          <Field label="Guidelines" hint="House style, formatting, emoji, hashtags" htmlFor="brand-guidelines">
            <Textarea
              id="brand-guidelines"
              rows={4}
              maxLength={2000}
              value={form.guidelines}
              onChange={(e) => patch({ guidelines: e.target.value })}
              placeholder="Plain English, short paragraphs, at most two hashtags…"
            />
          </Field>
          <Field label="Always" hint="Enter to add" htmlFor="brand-do">
            <TagInput id="brand-do" value={form.doList} onChange={(doList) => patch({ doList })} placeholder="Lead with the customer outcome…" />
          </Field>
          <Field label="Never" hint="Enter to add" htmlFor="brand-dont">
            <TagInput id="brand-dont" value={form.dontList} onChange={(dontList) => patch({ dontList })} placeholder="synergy, revolutionary…" />
          </Field>
        </Card>
      </div>

      <aside className="sticky top-4 flex flex-col gap-4 rounded-[22px] border border-edge bg-card p-5">
        <p className="text-[15px] text-fg">{dirty ? "Unsaved changes" : "All changes saved"}</p>
        <p className="flex gap-2.5 text-[13px] leading-relaxed text-muted">
          <InfoIcon className="mt-0.5 size-4 shrink-0" />
          The agent pulls this profile before its first draft in a campaign and checks drafts against the “Never” list.
        </p>
        {form.tones.length ? (
          <div className="flex flex-wrap gap-1.5">
            {form.tones.map((tone) => (
              <span key={tone} className="rounded-full bg-hover px-2.5 py-1 text-[11.5px] text-muted">
                {tone}
              </span>
            ))}
          </div>
        ) : null}
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" disabled={!dirty || saving} onClick={() => setForm(initial)}>
            Discard
          </Button>
          <Button variant="primary" size="sm" className="flex-1" disabled={!dirty || saving} onClick={save}>
            {saving ? <Spinner className="size-3.5 border-bg/30 border-t-bg" /> : <CheckIcon className="size-3.5" />}
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </aside>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] border border-edge bg-card p-6">
      <h2 className="mb-5 text-[17px] tracking-[0.02em] text-fg">{title}</h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  )
}
