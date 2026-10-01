import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  test: {
    // Unit tests live next to the code; browser flows are Playwright's (e2e/).
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
})
