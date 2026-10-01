"use client"

import * as React from "react"
import { Image01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useMediaItems, useUploadMedia } from "@/api/hooks/use-media"
import { useSocialAccounts } from "@/api/hooks/use-social-accounts"
import { ACCEPTED_MEDIA } from "@/api/services"
import { cn } from "@/lib/cn"
import { PLATFORM_LIST, platformId } from "@/lib/platforms"
import { PlatformTile } from "@/components/platform-glyph"
import PromptBar, {
  type PromptBarAttachment,
  type PromptBarCommand,
  type PromptBarSource,
} from "@/components/reactbits/PromptBar"

type Upload = { key: string; name: string; localUrl: string; mediaId?: string; failed?: boolean }

export type ComposerSubmit = { mediaIds: string[] }

/** Quick replies for the approval flow; `/` opens them. */
const COMMANDS: PromptBarCommand[] = [
  { key: "approve", name: "/approve", description: "Approve the latest draft", insert: "Yes, go ahead." },
  { key: "schedule", name: "/schedule", description: "Queue it at the best time", insert: "Schedule it for the next best time." },
  { key: "tomorrow", name: "/tomorrow", description: "Queue it for tomorrow morning", insert: "Schedule it for tomorrow at 9am." },
  { key: "shorter", name: "/shorter", description: "Tighten the copy", insert: "Make it shorter." },
  { key: "revise", name: "/revise", description: "Ask for changes", insert: "Revise the draft:" },
  { key: "cancel", name: "/cancel", description: "Don’t post it", insert: "Don’t post this." },
]

type Recognition = {
  lang: string
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
}
type RecognitionCtor = new () => Recognition

function speechRecognition(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** One utterance from the browser's speech recognition. */
function dictate(Ctor: RecognitionCtor) {
  return new Promise<string>((resolve, reject) => {
    const recognition = new Ctor()
    let text = ""
    recognition.lang = navigator.language || "en-US"
    recognition.interimResults = false
    recognition.onresult = (event) => {
      text = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
    }
    recognition.onerror = (event) => reject(new Error(event.error))
    recognition.onend = () => resolve(text.trim())
    recognition.start()
  })
}

export function Composer({
  value,
  onValueChange,
  onSubmit,
  busy,
  autoFocus,
  initialMediaIds = [],
  placeholder = "Ask for a post, a schedule, or a rewrite…",
  className,
  focusKey,
  sendDisabled = false,
}: {
  value: string
  onValueChange: (value: string) => void
  onSubmit: (extra: ComposerSubmit) => void
  busy: boolean
  autoFocus?: boolean
  /** Library images to start with attached (e.g. from "Use in a post"). */
  initialMediaIds?: string[]
  placeholder?: string
  className?: string
  /** Change to focus the field, e.g. after pre-filling a quick reply. */
  focusKey?: number
  /** Keep typing allowed but block sending (e.g. no channel to draft for yet). */
  sendDisabled?: boolean
}) {
  const fileInput = React.useRef<HTMLInputElement>(null)
  const accounts = useSocialAccounts()
  const upload = useUploadMedia()
  const [uploads, setUploads] = React.useState<Upload[]>([])
  const [libraryIds, setLibraryIds] = React.useState(initialMediaIds)
  const library = useMediaItems(libraryIds)
  const [Recognition] = React.useState(speechRecognition)

  // `+` / `@`: attach an image, or name a channel for the agent to use.
  const sources = React.useMemo<PromptBarSource[]>(
    () => [
      {
        key: "image",
        name: "Upload image",
        description: "JPEG or PNG — Instagram needs one",
        icon: Image01Icon,
        attach: true,
      },
      ...PLATFORM_LIST.filter((platform) => platform.connectable).map((platform) => {
        const linked = (accounts.data ?? []).filter(
          (account) => platformId(account.platform) === platform.id && account.status !== "DISCONNECTED",
        )
        const active = linked.find((account) => account.status === "ACTIVE")
        return {
          key: platform.id,
          name: platform.name,
          description: active ? active.accountName : linked.length ? "Needs reconnecting" : "Not connected",
          icon: <PlatformTile platform={platform.id} className="size-[18px] rounded-[5px]" glyphClassName="size-2.5" />,
        }
      }),
    ],
    [accounts.data],
  )

  const addFiles = (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      if (!ACCEPTED_MEDIA.includes(file.type as (typeof ACCEPTED_MEDIA)[number])) {
        toast.error(`${file.name} isn’t a JPEG or PNG`)
        continue
      }
      const key = `${file.name}-${file.size}-${Date.now()}`
      setUploads((current) => [...current, { key, name: file.name, localUrl: URL.createObjectURL(file) }])
      upload.mutate(
        { file },
        {
          onSuccess: (media) =>
            setUploads((current) => current.map((item) => (item.key === key ? { ...item, mediaId: media.id } : item))),
          onError: (error) => {
            setUploads((current) => current.map((item) => (item.key === key ? { ...item, failed: true } : item)))
            toast.error(`Couldn’t upload ${file.name}`, { description: errorMessage(error) })
          },
        },
      )
    }
  }

  const remove = (key: string) => {
    if (key.startsWith("library:")) {
      setLibraryIds((current) => current.filter((id) => `library:${id}` !== key))
      return
    }
    setUploads((current) => {
      const item = current.find((entry) => entry.key === key)
      if (item) URL.revokeObjectURL(item.localUrl)
      return current.filter((entry) => entry.key !== key)
    })
  }

  const attachments: PromptBarAttachment[] = [
    ...library.map((query, index) => ({
      key: `library:${libraryIds[index]}`,
      name: query.data?.originalFilename ?? "Library image",
      thumbnail: query.data?.previewUrl ?? undefined,
      loading: query.isPending,
    })),
    ...uploads.map((item) => ({
      key: item.key,
      name: item.name,
      thumbnail: item.localUrl,
      loading: !item.mediaId && !item.failed,
      failed: item.failed,
    })),
  ]
  const uploading = uploads.some((item) => !item.mediaId && !item.failed)
  const mediaIds = [...libraryIds, ...uploads.flatMap((item) => (item.mediaId ? [item.mediaId] : []))]

  return (
    <div
      className={cn(
        "rounded-[22px] border border-edge-strong shadow-[0_30px_80px_-30px_rgb(0_0_0/0.9)] transition-[border-color,box-shadow] duration-200 focus-within:border-white/25",
        className,
      )}
    >
      <PromptBar
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        sources={sources}
        commands={COMMANDS}
        models={[]}
        efforts={[]}
        busy={busy}
        canSend={!sendDisabled && !uploading && value.trim().length > 0}
        attachments={attachments}
        onRemoveAttachment={remove}
        onAttach={() => fileInput.current?.click()}
        onDictate={
          Recognition
            ? () =>
                dictate(Recognition).catch((error: unknown) => {
                  toast.error("Couldn’t hear that", { description: errorMessage(error) })
                  return ""
                })
            : undefined
        }
        onSend={() => {
          onSubmit({ mediaIds })
          for (const item of uploads) URL.revokeObjectURL(item.localUrl)
          setUploads([])
          setLibraryIds([])
        }}
        autoFocus={autoFocus}
        focusKey={focusKey}
        hint={
          <>
            <span>
              <kbd>@</kbd>images &amp; channels
            </span>
            <span>
              <kbd>/</kbd>quick replies
            </span>
          </>
        }
        background="var(--app-card)"
        color="var(--app-fg)"
        menuBackground="var(--app-raised)"
        sparkColor="#8d80ff"
        width={2000}
        radius={21}
        maxRows={8}
      />
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPTED_MEDIA.join(",")}
        multiple
        hidden
        onChange={(event) => {
          addFiles(event.target.files)
          event.target.value = ""
        }}
      />
    </div>
  )
}
