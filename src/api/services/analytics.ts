import { get } from "../client"
import type {
  AnalyticsAccount,
  AnalyticsOverview,
  AnalyticsPostDetail,
  AnalyticsPostsPage,
  AnalyticsPostsQuery,
  AnalyticsRange,
} from "../types"
import { clientPath, type Scope } from "./scope"

const base = (scope: Scope) => `${clientPath(scope)}/analytics`

export const analyticsApi = {
  accounts: (scope: Scope) => get<AnalyticsAccount[]>(`${base(scope)}/accounts`),
  overview: (scope: Scope, accountId: string, range: AnalyticsRange) =>
    get<AnalyticsOverview>(`${base(scope)}/accounts/${accountId}/overview`, { params: { range } }),
  posts: (scope: Scope, accountId: string, query: AnalyticsPostsQuery) =>
    get<AnalyticsPostsPage>(`${base(scope)}/accounts/${accountId}/posts`, { params: query }),
  post: (scope: Scope, variantId: string) => get<AnalyticsPostDetail>(`${base(scope)}/posts/${variantId}`),
}
