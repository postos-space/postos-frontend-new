# Testing

| Layer | Tool | Command | Where |
|-------|------|---------|-------|
| Unit | Vitest 4 | `npm test` | `src/**/*.test.ts`, next to the code |
| Browser (E2E) | Playwright 1.63 | `npm run test:e2e` | `e2e/**/*.test.ts` |

## Unit tests

Pure logic: formatting, post-status rules, scheduling, API error handling. Node environment, no DOM. Use `vi.useFakeTimers()` and `vi.setSystemTime()` for anything time-based.

## Browser tests

Playwright starts `npm run dev` (or reuses a running dev server on :3000). The PostOS API is **mocked in the page**, so no backend, database, Gemini or S3 is needed:

```ts
import { mockApi, collectConsoleErrors, media } from "./support/mock-api"

test("…", async ({ page }) => {
  const errors = collectConsoleErrors(page)
  const { state, requests } = await mockApi(page, { media: [media()] })
  await page.goto("/assets")
  // assert on the page, on `requests` (what the app sent) and on `errors`
})
```

- `mockApi` serves an in-memory workspace with one brand. Override any part of the state (`signedIn`, `clients`, `accounts`, `media`, `posts`, `postDetails`, `previews`, `conversations`, `conversationDetails`, `profile`).
- Unknown endpoints answer **501 `UNMOCKED`**. Add the endpoint to `mock-api.ts` rather than letting a test reach a real server.
- Locally the tests run in your installed Chrome (`channel: "chrome"`); CI installs Playwright's Chromium.

## Conventions

- Regression tests are named `{component}.regression-N.test.ts` and start with a comment naming the issue and the report that found it.
- Assert behavior the user sees or the request the app sends, not implementation details.
- Test new functions, regressions, error paths, and both branches of a condition.
