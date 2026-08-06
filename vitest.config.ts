import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  resolve: {
    alias: [
      { find: /^@\/(.*)$/, replacement: path.resolve(__dirname, "src/$1") },
      // `server-only` exists to fail the build when a server module is pulled
      // into a client bundle. Under Vitest we are deliberately importing those
      // modules directly, so stub it out.
      {
        find: /^server-only$/,
        replacement: path.resolve(__dirname, "src/test/server-only-stub.ts"),
      },
    ],
  },
});
