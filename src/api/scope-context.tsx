"use client"

import * as React from "react"

import type { Scope } from "./services"
import type { AuthUser, Client, WorkspaceSummary } from "./types"

export type ScopeValue = {
  user: AuthUser
  workspace: WorkspaceSummary
  workspaces: WorkspaceSummary[]
  /** The active brand. */
  client: Client
  clients: Client[]
  scope: Scope
}

const ScopeContext = React.createContext<ScopeValue | null>(null)

/** Provided by the app layout once the session, workspace and brand are loaded. */
export const ScopeProvider = ScopeContext.Provider

export function useScopeContext() {
  const value = React.useContext(ScopeContext)
  if (!value) throw new Error("useScope must be used inside the signed-in app layout")
  return value
}

/** `{ workspaceId, clientId }` for client-scoped API calls. */
export function useScope() {
  return useScopeContext().scope
}
