"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"

/**
 * UI preferences only, persisted to localStorage. Server data (posts,
 * campaigns, accounts…) lives in React Query, see `src/api`.
 */
export type UiState = {
  sidebarCollapsed: boolean
  /** The workspace and brand (client) the app is scoped to. */
  workspaceId: string | null
  clientId: string | null
  /** A brand just created in onboarding, still being asked to connect channels. */
  connectPromptClientId: string | null

  setSidebarCollapsed: (value: boolean) => void
  setScope: (scope: { workspaceId?: string | null; clientId?: string | null }) => void
  setConnectPrompt: (clientId: string | null) => void
  reset: () => void
}

export const useStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      workspaceId: null,
      clientId: null,
      connectPromptClientId: null,

      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setScope: (scope) => set(scope),
      setConnectPrompt: (connectPromptClientId) => set({ connectPromptClientId }),
      reset: () => set({ workspaceId: null, clientId: null, connectPromptClientId: null }),
    }),
    { name: "postos.ui.v2", version: 2 },
  ),
)
