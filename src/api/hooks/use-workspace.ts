"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "../query-keys"
import { useScopeContext } from "../scope-context"
import { workspacesApi } from "../services"

export function useWorkspace() {
  const { workspace } = useScopeContext()
  return useQuery({
    queryKey: queryKeys.workspace(workspace.id),
    queryFn: () => workspacesApi.get(workspace.id),
  })
}

export function useWorkspaceMembers() {
  const { workspace } = useScopeContext()
  return useQuery({
    queryKey: queryKeys.members(workspace.id),
    queryFn: () => workspacesApi.members(workspace.id),
  })
}

export function useRenameWorkspace() {
  const { workspace } = useScopeContext()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => workspacesApi.rename(workspace.id, name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspace(workspace.id) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.session })
    },
  })
}
