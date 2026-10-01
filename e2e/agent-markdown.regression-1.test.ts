// Regression: /review finding on src/components/campaign/agent-parts.tsx (fixed in 0457184)
// Agent replies are model output: markdown links must only become links for http(s) targets.
// Report: .gstack/qa-reports/run-20260930T235952Z-qa/qa-report-localhost-2026-10-01.md
import { expect, test } from "@playwright/test"

import { mockApi } from "./support/mock-api"

const CONVERSATION = "77777777-7777-4777-8777-777777777777"
const AT = "2026-10-01T09:00:00.000Z"

test("only web links in an agent reply are clickable", async ({ page }) => {
  await mockApi(page, {
    conversations: [{ id: CONVERSATION, title: "Links", updatedAt: AT, lastMessagePreview: null }],
    conversationDetails: [
      {
        id: CONVERSATION,
        workspaceId: "11111111-1111-4111-8111-111111111111",
        clientId: "22222222-2222-4222-8222-222222222222",
        title: "Links",
        createdAt: AT,
        updatedAt: AT,
        nextMessagesCursor: null,
        posts: [],
        messages: [
          { id: "m1", role: "USER", content: { text: "Where do I reconnect?" }, createdAt: AT },
          {
            id: "m2",
            role: "ASSISTANT",
            content: { text: "Open [the docs](https://example.com/docs), or [reconnect here](javascript:alert(1)) or [call us](tel:123)." },
            createdAt: "2026-10-01T09:00:05.000Z",
          },
        ],
      },
    ],
  })
  await page.goto(`/campaigns/${CONVERSATION}`)

  await expect(page.getByRole("link", { name: "the docs" })).toHaveAttribute("href", "https://example.com/docs")
  await expect(page.getByText("reconnect here")).toBeVisible()
  await expect(page.getByRole("link", { name: "reconnect here" })).toHaveCount(0)
  await expect(page.getByRole("link", { name: "call us" })).toHaveCount(0)
})
