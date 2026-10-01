import { get, patch } from "../client"
import type { Workspace, WorkspaceMember } from "../types"

export const workspacesApi = {
  list: () => get<Workspace[]>("/workspaces"),
  get: (workspaceId: string) => get<Workspace>(`/workspaces/${workspaceId}`),
  rename: (workspaceId: string, name: string) => patch<Workspace>(`/workspaces/${workspaceId}`, { name }),
  members: (workspaceId: string) => get<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`),
}
