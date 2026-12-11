import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    // Node by default; DOM tests opt in with a `// @vitest-environment jsdom` header.
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
});
