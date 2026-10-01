# PostOS — new frontend

Next.js 16 (App Router) + Tailwind CSS v4 + TypeScript, talking to the PostOS API (`postosBuild/apps/api`) with
axios and TanStack Query.

```bash
npm install
npm run dev
```

The API must be running (default `http://localhost:4000/api/v1`) with `CORS_ORIGINS` including
`http://localhost:3000` and `WEB_URL=http://localhost:3000` (OAuth callbacks redirect back here). To point at another
API, set `NEXT_PUBLIC_API_URL` in `.env.local`.

Open http://localhost:3000 → sign up (creates a user and workspace) → create your first brand → dashboard.

## Routes

| Route              | What                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `/signup` `/login` | Auth, with the halftone showreel                                                           |
| `/home`            | Explore: playbooks, this week (next up + stats), recent drafts, latest images               |
| `/create`          | New campaign: brief composer (channels, image attachments). Accepts `?prompt=&media=`      |
| `/campaigns`       | Campaigns (agent conversations): search, delete                                            |
| `/campaigns/[id]`  | Transcript with the publisher agent; drafts render as post cards you can approve / schedule |
| `/schedule`        | Planner: week time-grid (drag to a day *and* time), month, queue, published. `?post=<id>`  |
| `/assets`          | Media library: upload (JPEG/PNG), preview, delete, “use in a post”                          |
| `/connections`     | Social accounts: OAuth connect / reconnect / disconnect, Facebook Page picker              |
| `/brandkit`        | Brand (client) details and brand profile the agent reads                                   |
| `/settings`        | Account, workspace name + members, brands (create / switch / archive)                      |

`⌘K` / `Ctrl+K` starts a new campaign from anywhere.

## Data layer

```
src/api/
  client.ts           axios instance: cookie session, CSRF header, single-flight 401 → /auth/refresh → retry, ApiError
  types.ts            API response / request shapes (mirrors apps/api/openapi.json)
  services/           one module per API domain — plain axios calls
    auth.ts  workspaces.ts  clients.ts  conversations.ts  posts.ts  social-accounts.ts  media.ts
  query-keys.ts       TanStack Query key factory
  hooks/              React Query hooks per domain (queries + mutations with cache invalidation)
  scope-context.tsx   the active workspace + brand, provided by app/(app)/layout.tsx
```

- Auth is the API's httpOnly cookie session. The CSRF token returned by login / signup / refresh / me is kept in
  memory and sent as `x-csrf-token` on POST / PUT / PATCH / DELETE.
- The API is agency-shaped (workspace → clients). The app works on one **brand** (client) at a time; the choice is
  remembered in `lib/store.ts` (UI preferences only — no server data is persisted locally).
- The agent replies in one request; `useMessageSends` (mutation state) keeps the “thinking” state and failed-send retry
  alive across the `/create` → `/campaigns/<id>` navigation.
- OAuth callbacks land on `/workspaces/[workspaceId]/clients/[clientId]/connections`, which switches to that brand and
  forwards the result to `/connections`.

## Structure

```
src/
  app/(auth)/             signup + login, sharing the showreel layout
  app/(app)/              dashboard pages; the layout gates on session → workspace → brand
  components/ui/          primitives on Base UI (dialog, popover, menu, tooltip…) + loaders
  components/reactbits/   components from reactbits.dev — near-verbatim, edits marked inline
  components/shell/       sidebar (brand switcher), top bar, nav config
  components/campaign/    composer, chat view, post card + platform previews, schedule picker, post actions
  components/schedule/    week time-grid + event cards, month grid (dnd-kit)
  components/brand/       brand creation / onboarding
  components/showreel/    WebGL halftone renderer for the auth page
  components/visual.tsx   decorative visuals drawn in CSS (playbook cards)
  lib/                    platforms, post-status helpers, scheduling slots, formatting, UI store
```

## Themes

The dashboard is dark. `/schedule` uses a warm "planner" surface: the `.surface-cream` class in `globals.css`
re-points the colour tokens, and `app/(app)/layout.tsx` applies it by route.

## Not in the API yet

Editing a draft's text directly (the card's “Request an edit” asks the agent for a revised draft instead), engagement
metrics, renaming / pinning campaigns, TikTok / YouTube connections, and Google sign-in.
