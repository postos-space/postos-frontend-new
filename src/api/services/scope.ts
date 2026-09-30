/** Workspace + client every client-scoped endpoint lives under. */
export type Scope = { workspaceId: string; clientId: string }

export const clientPath = ({ workspaceId, clientId }: Scope) => `/workspaces/${workspaceId}/clients/${clientId}`
