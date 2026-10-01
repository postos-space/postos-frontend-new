import { del, get, post } from "../client"
import type {
  Paginated,
  PostDetail,
  PostPreview,
  PostStatus,
  PostStatusResponse,
  PostSummary,
  PublishResponse,
  ScheduleResponse,
} from "../types"
import { clientPath, type Scope } from "./scope"

const base = (scope: Scope) => `${clientPath(scope)}/posts`

export const postsApi = {
  list: (scope: Scope, params?: { cursor?: string; limit?: number; status?: PostStatus }) =>
    get<Paginated<PostSummary>>(base(scope), { params }),
  get: (scope: Scope, postId: string) => get<PostDetail>(`${base(scope)}/${postId}`),
  preview: (scope: Scope, postId: string) => get<PostPreview>(`${base(scope)}/${postId}/preview`),
  publish: (scope: Scope, postId: string) => post<PublishResponse>(`${base(scope)}/${postId}/publish`),
  /** Approves and schedules, or reschedules. `scheduledAt` must carry an offset or Z. */
  schedule: (scope: Scope, postId: string, scheduledAt: string) =>
    post<ScheduleResponse>(`${base(scope)}/${postId}/schedule`, { scheduledAt }),
  unschedule: (scope: Scope, postId: string) => del<PostStatusResponse>(`${base(scope)}/${postId}/schedule`),
  cancel: (scope: Scope, postId: string) => post<PostStatusResponse>(`${base(scope)}/${postId}/cancel`),
}
