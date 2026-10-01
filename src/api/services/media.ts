import axios from "axios"

import { del, get, post } from "../client"
import type { CreateUploadInput, CreateUploadResponse, Media, MediaMimeType, Paginated } from "../types"
import { clientPath, type Scope } from "./scope"

const base = (scope: Scope) => `${clientPath(scope)}/media`

export const ACCEPTED_MEDIA: MediaMimeType[] = ["image/jpeg", "image/png"]

export const mediaApi = {
  list: (scope: Scope, params?: { cursor?: string; limit?: number }) => get<Paginated<Media>>(base(scope), { params }),
  get: (scope: Scope, mediaId: string) => get<Media>(`${base(scope)}/${mediaId}`),
  remove: (scope: Scope, mediaId: string) => del(`${base(scope)}/${mediaId}`),
  createUpload: (scope: Scope, input: CreateUploadInput) => post<CreateUploadResponse>(`${base(scope)}/uploads`, input),
  complete: (scope: Scope, mediaId: string) => post<Media>(`${base(scope)}/${mediaId}/complete`),

  /** Start an upload, PUT the bytes straight to storage, then mark it complete. */
  async upload(scope: Scope, file: File, onProgress?: (fraction: number) => void) {
    const ticket = await mediaApi.createUpload(scope, {
      fileName: file.name,
      mimeType: file.type as MediaMimeType,
      sizeBytes: file.size,
    })
    // Presigned storage URL: plain axios, no API cookies or CSRF header.
    await axios.put(ticket.uploadUrl, file, {
      headers: ticket.headers,
      onUploadProgress: (event) => event.total && onProgress?.(event.loaded / event.total),
    })
    return mediaApi.complete(scope, ticket.mediaId)
  },
}
