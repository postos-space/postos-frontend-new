import { del, get, post } from "../client"
import type { AuthorizeResponse, FacebookPage, SocialAccount } from "../types"
import { clientPath, type Scope } from "./scope"

/** Platforms the API can link today. */
export type ConnectablePlatform = "linkedin" | "x" | "facebook" | "instagram"

const base = (scope: Scope) => `${clientPath(scope)}/social-accounts`

export const socialAccountsApi = {
  list: (scope: Scope) => get<SocialAccount[]>(base(scope)),
  /** Returns the provider's consent URL; the browser is sent there. */
  authorize: (scope: Scope, platform: ConnectablePlatform) =>
    post<AuthorizeResponse>(`${base(scope)}/${platform}/authorize`),
  disconnect: (scope: Scope, socialAccountId: string) => del(`${base(scope)}/${socialAccountId}`),
  facebookPages: (scope: Scope) => get<FacebookPage[]>(`${base(scope)}/facebook/pages`),
  connectFacebookPage: (scope: Scope, pageId: string) =>
    post<SocialAccount>(`${base(scope)}/facebook/pages/${pageId}/connect`),
}
