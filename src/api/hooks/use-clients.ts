"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScope, useScopeContext } from "../scope-context"
import { clientsApi } from "../services"
import type { BrandProfileInput, Client, ClientInput } from "../types"

/** Brands (clients) in a workspace, archived ones included. */
export function useClients(workspaceId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.clients(workspaceId ?? ""),
    queryFn: () => clientsApi.list(workspaceId!, { includeArchived: true, limit: 100 }).then((page) => page.items),
    enabled: !!workspaceId,
  })
}

export function useCreateClient(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ClientInput) => clientsApi.create(workspaceId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.clients(workspaceId) }),
  })
}

function useClientMutation<TInput>(run: (client: Client, input: TInput) => Promise<Client>) {
  const { workspace } = useScopeContext()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ client, input }: { client: Client; input: TInput }) => run(client, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.clients(workspace.id) }),
  })
}

const scopeOf = (client: Client) => ({ workspaceId: client.workspaceId, clientId: client.id })

export function useUpdateClient() {
  return useClientMutation((client, input: Partial<ClientInput>) => clientsApi.update(scopeOf(client), input))
}

export function useSetClientArchived() {
  return useClientMutation((client, archived: boolean) =>
    archived ? clientsApi.archive(scopeOf(client)) : clientsApi.unarchive(scopeOf(client)),
  )
}

export function useBrandProfile() {
  const scope = useScope()
  return useQuery({
    queryKey: queryKeys.brandProfile(scope),
    queryFn: () => clientsApi.brandProfile(scope),
  })
}

export function useSaveBrandProfile() {
  const scope = useScope()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: BrandProfileInput) => clientsApi.saveBrandProfile(scope, input),
    onSuccess: (profile) => queryClient.setQueryData(queryKeys.brandProfile(scope), profile),
  })
}
