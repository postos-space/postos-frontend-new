import { del, get, post } from "../client"
import type {
  Conversation,
  ConversationDetail,
  ConversationListItem,
  Paginated,
  SendMessageInput,
  SendMessageResponse,
} from "../types"
import { clientPath, type Scope } from "./scope"

const base = (scope: Scope) => `${clientPath(scope)}/conversations`

export const conversationsApi = {
  list: (scope: Scope, params?: { cursor?: string; limit?: number }) =>
    get<Paginated<ConversationListItem>>(base(scope), { params }),
  get: (scope: Scope, conversationId: string, params?: { cursor?: string; limit?: number }) =>
    get<ConversationDetail>(`${base(scope)}/${conversationId}`, { params }),
  create: (scope: Scope, title?: string) => post<Conversation>(base(scope), title ? { title } : {}),
  remove: (scope: Scope, conversationId: string) => del(`${base(scope)}/${conversationId}`),
  /** Runs the publisher agent; resolves once it has replied (can take a while). */
  send: (scope: Scope, conversationId: string, input: SendMessageInput) =>
    post<SendMessageResponse>(`${base(scope)}/${conversationId}/messages`, input),
}
