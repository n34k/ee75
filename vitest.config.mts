import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": root.replace(/\/$/, ""),
      // "server-only" throws outside a React Server build, so stub it in tests.
      "server-only": `${root}tests/server-only.ts`,
    },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
