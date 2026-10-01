"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ImageOffIcon, SearchIcon, SendIcon, Trash2Icon, UploadIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useDeleteMedia, useMediaItem, useMediaLibrary, useMediaPreviewUrl, useUploadMedia } from "@/api/hooks/use-media"
import { ACCEPTED_MEDIA } from "@/api/services"
import type { Media } from "@/api/types"
import { cn } from "@/lib/cn"
import { pluralize } from "@/lib/format"
import { Button, ButtonLink } from "@/components/ui/button"
import { Modal } from "@/components/ui/dialog"
import { Input } from "@/components/ui/field"
import { TimeAgo } from "@/components/ui/time-ago"
import { ErrorState, Skeleton, Spinner } from "@/components/ui/loader"
import { PageContainer } from "@/components/home/section"
import GlareHover from "@/components/reactbits/GlareHover"

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function AssetsView() {
  const router = useRouter()
  const params = useSearchParams()
  const library = useMediaLibrary()
  const upload = useUploadMedia()
  const fileInput = React.useRef<HTMLInputElement>(null)
  const [query, setQuery] = React.useState("")
  const [uploading, setUploading] = React.useState<{ name: string; progress: number }[]>([])
  const openId = params.get("open")

  const setOpen = (id: string | null) => router.replace(id ? `/assets?open=${id}` : "/assets", { scroll: false })

  const items = React.useMemo(() => {
    const needle = query.trim().toLowerCase()
    return (library.data ?? []).filter((item) => !needle || (item.originalFilename ?? "").toLowerCase().includes(needle))
  }, [library.data, query])

  const addFiles = (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      if (!ACCEPTED_MEDIA.includes(file.type as (typeof ACCEPTED_MEDIA)[number])) {
        toast.error(`${file.name} isn’t a JPEG or PNG`)
        continue
      }
      setUploading((current) => [...current, { name: file.name, progress: 0 }])
      const done = () => setUploading((current) => current.filter((item) => item.name !== file.name))
      upload.mutate(
        {
          file,
          onProgress: (progress) =>
            setUploading((current) => current.map((item) => (item.name === file.name ? { ...item, progress } : item))),
        },
        {
          onSuccess: () => {
            done()
            toast.success(`${file.name} uploaded`)
          },
          onError: (error) => {
            done()
            toast.error(`Couldn’t upload ${file.name}`, { description: errorMessage(error) })
          },
        },
      )
    }
  }

  return (
    <PageContainer>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
          <Input
            aria-label="Search images"
            placeholder="Search file names"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-10"
          />
        </div>
        {library.data ? <span className="text-[13px] text-muted">{pluralize(library.data.length, "image")}</span> : null}
        <Button variant="primary" className="ml-auto" onClick={() => fileInput.current?.click()}>
          <UploadIcon className="size-4" />
          Upload images
        </Button>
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

      {uploading.length ? (
        <ul className="mt-6 flex flex-col gap-2">
          {uploading.map((item) => (
            <li key={item.name} className="flex items-center gap-3 rounded-xl border border-edge bg-card px-4 py-2.5 text-[13px]">
              <Spinner className="size-4" />
              <span className="min-w-0 flex-1 truncate text-fg-soft">{item.name}</span>
              <span className="h-1 w-32 overflow-hidden rounded-full bg-edge">
                <span className="block h-full bg-fg-soft transition-all" style={{ width: `${Math.round(item.progress * 100)}%` }} />
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {library.isPending ? (
        <div className="mt-8 columns-2 gap-4 md:columns-3 xl:columns-4">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className={cn("mb-4 rounded-[20px]", index % 3 ? "h-56" : "h-72")} />
          ))}
        </div>
      ) : library.isError ? (
        <ErrorState error={library.error} title="Couldn’t load the media library" onRetry={() => library.refetch()} />
      ) : items.length === 0 ? (
        <div
          className="mt-10 flex flex-col items-center gap-3 rounded-[22px] border border-dashed border-edge-strong px-6 py-16 text-center"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            addFiles(event.dataTransfer.files)
          }}
        >
          <UploadIcon className="size-6 text-faint" />
          <p className="text-[16px] text-fg">{library.data.length ? "No images match" : "No images yet"}</p>
          <p className="text-[13.5px] text-muted">
            {library.data.length ? "Try another search." : "Upload JPEG or PNG images — or drop them here — to attach them to posts."}
          </p>
        </div>
      ) : (
        <>
          <div
            className="stagger mt-8 columns-2 gap-4 md:columns-3 xl:columns-4"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              addFiles(event.dataTransfer.files)
            }}
          >
            {items.map((item) => (
              <MediaTile key={item.id} media={item} onOpen={() => setOpen(item.id)} />
            ))}
          </div>
          {library.hasNextPage ? (
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" size="sm" disabled={library.isFetchingNextPage} onClick={() => library.fetchNextPage()}>
                {library.isFetchingNextPage ? <Spinner className="size-3.5" /> : null}
                {library.isFetchingNextPage ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : null}
        </>
      )}

      <MediaDetail mediaId={openId} onClose={() => setOpen(null)} />
    </PageContainer>
  )
}

function MediaTile({ media, onOpen }: { media: Media; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group mb-4 block w-full break-inside-avoid text-left focus-visible:outline-2 focus-visible:outline-accent"
    >
      <GlareHover
        width="100%"
        height="auto"
        background="transparent"
        borderRadius="20px"
        borderColor="rgba(255,255,255,0.07)"
        glareOpacity={0.22}
        className="block"
      >
        <MediaImage media={media} className="w-full" />
        {media.status !== "READY" ? (
          <span className="absolute top-3 right-3 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white/80 capitalize backdrop-blur">
            {media.status.toLowerCase()}
          </span>
        ) : null}
      </GlareHover>
      <span className="mt-2.5 block truncate px-1 text-[14px] text-fg">{media.originalFilename ?? "Untitled image"}</span>
      <span className="block px-1 text-[12.5px] text-muted">
        {media.width && media.height ? `${media.width}×${media.height} · ` : ""}
        <TimeAgo iso={media.createdAt} />
      </span>
    </button>
  )
}

function MediaImage({ media, className }: { media: Media; className?: string }) {
  const preview = useMediaPreviewUrl(media)
  if (!preview.url) {
    return (
      <div
        className={cn("flex items-center justify-center bg-raised text-faint", preview.loading && "animate-pulse", className)}
        style={{ aspectRatio: media.width && media.height ? `${media.width} / ${media.height}` : "1 / 1" }}
      >
        {preview.loading ? null : <ImageOffIcon className="size-6" />}
      </div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- presigned storage URL
    <img
      src={preview.url}
      alt={media.originalFilename ?? ""}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      className={cn("block h-auto object-cover", className)}
    />
  )
}

function MediaDetail({ mediaId, onClose }: { mediaId: string | null; onClose: () => void }) {
  const media = useMediaItem(mediaId ?? undefined)
  const remove = useDeleteMedia()
  const [confirming, setConfirming] = React.useState(false)

  return (
    <Modal open={!!mediaId} onOpenChange={(next) => !next && onClose()} bare className="max-w-4xl">
      {media.isPending ? (
        <div className="flex h-72 items-center justify-center">
          <Spinner />
        </div>
      ) : media.isError ? (
        <div className="relative">
          <CloseButton onClose={onClose} className="absolute top-4 right-4" />
          <ErrorState error={media.error} title="Couldn’t load this image" />
        </div>
      ) : (
        <div className="grid max-h-[calc(100dvh-2rem)] overflow-y-auto md:grid-cols-[1.2fr_1fr]">
          <div className="flex items-center justify-center bg-black p-6">
            <MediaImage media={media.data} className="max-h-[70dvh] w-auto max-w-full rounded-xl" />
          </div>

          <div className="flex flex-col gap-5 p-6">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[18px] leading-snug text-fg">{media.data.originalFilename ?? "Untitled image"}</p>
                <p className="mt-1 text-[12.5px] text-muted">Uploaded <TimeAgo iso={media.data.createdAt} /></p>
              </div>
              <CloseButton onClose={onClose} />
            </div>

            <dl className="grid grid-cols-2 gap-3 text-[12.5px]">
              {[
                ["Type", media.data.mimeType.replace("image/", "").toUpperCase()],
                ["Size", formatBytes(media.data.sizeBytes)],
                ["Dimensions", media.data.width && media.data.height ? `${media.data.width} × ${media.data.height}` : "—"],
                ["Status", media.data.status.toLowerCase()],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-panel px-3 py-2.5">
                  <dt className="text-faint">{label}</dt>
                  <dd className="mt-0.5 text-fg-soft capitalize">{value}</dd>
                </div>
              ))}
            </dl>
            {media.data.failureReason ? (
              <p className="rounded-xl bg-bad/10 p-2.5 text-[12.5px] text-bad">{media.data.failureReason}</p>
            ) : null}

            <div className="mt-auto flex flex-wrap gap-2 border-t border-edge pt-4">
              {media.data.status === "READY" ? (
                <ButtonLink href={`/create?media=${media.data.id}`} variant="primary" size="sm" className="h-9">
                  <SendIcon className="size-3.5" />
                  Use in a post
                </ButtonLink>
              ) : null}
              {confirming ? (
                <span className="ml-auto flex items-center gap-2">
                  <span className="text-[12.5px] text-muted">Delete for good?</span>
                  <Button size="sm" variant="ghost" className="h-9" onClick={() => setConfirming(false)}>
                    Keep
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="h-9"
                    disabled={remove.isPending}
                    onClick={() =>
                      remove.mutate(media.data.id, {
                        onSuccess: () => {
                          setConfirming(false)
                          onClose()
                          toast.success("Image deleted")
                        },
                        onError: (error) => toast.error("Couldn’t delete the image", { description: errorMessage(error) }),
                      })
                    }
                  >
                    {remove.isPending ? <Spinner className="size-3.5 border-bad/30 border-t-bad" /> : <Trash2Icon className="size-3.5" />}
                    Delete
                  </Button>
                </span>
              ) : (
                <Button size="sm" variant="danger" className="ml-auto h-9" onClick={() => setConfirming(true)}>
                  <Trash2Icon className="size-3.5" />
                  Delete
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

function CloseButton({ onClose, className }: { onClose: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label="Close"
      onClick={onClose}
      className={cn("flex size-8 items-center justify-center rounded-lg text-muted hover:bg-hover hover:text-fg", className)}
    >
      <XIcon className="size-4" />
    </button>
  )
}

export default function AssetsPage() {
  return (
    <React.Suspense>
      <AssetsView />
    </React.Suspense>
  )
}
