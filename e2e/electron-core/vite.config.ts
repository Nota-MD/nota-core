import { resolve } from "node:path";
import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";

export default defineConfig({
  root: fileURLToPath(new URL("./renderer", import.meta.url)),
  base: "./",
  resolve: {
    alias: [
      {
        find: /^@nota-md\/core$/,
        replacement: resolve(
          fileURLToPath(new URL("../../..", import.meta.url)),
          "dist/editor/core-entry.js",
        ),
      },
      {
        find: /^@nota-md\/core\/styles\.css$/,
        replacement: resolve(
          fileURLToPath(new URL("../../..", import.meta.url)),
          "dist/nota-core.css",
        ),
      },
    ],
  },
  build: {
    outDir: fileURLToPath(new URL("./renderer/dist", import.meta.url)),
    emptyOutDir: true,
    target: "es2022",
    modulePreload: false,
  },
});
