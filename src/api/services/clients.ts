import { ApiError, get, patch, post, put } from "../client"
import type { BrandProfile, BrandProfileInput, Client, ClientInput, Paginated } from "../types"
import { clientPath, type Scope } from "./scope"

export const clientsApi = {
  list: (workspaceId: string, params?: { includeArchived?: boolean; limit?: number; cursor?: string }) =>
    get<Paginated<Client>>(`/workspaces/${workspaceId}/clients`, { params }),
  get: (scope: Scope) => get<Client>(clientPath(scope)),
  create: (workspaceId: string, input: ClientInput) => post<Client>(`/workspaces/${workspaceId}/clients`, input),
  update: (scope: Scope, input: Partial<ClientInput>) => patch<Client>(clientPath(scope), input),
  archive: (scope: Scope) => post<Client>(`${clientPath(scope)}/archive`),
  unarchive: (scope: Scope) => post<Client>(`${clientPath(scope)}/unarchive`),

  /** `null` until the brand profile has been saved once. */
  brandProfile: (scope: Scope) =>
    get<BrandProfile>(`${clientPath(scope)}/brand-profile`).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }),
  saveBrandProfile: (scope: Scope, input: BrandProfileInput) =>
    put<BrandProfile>(`${clientPath(scope)}/brand-profile`, input),
}
