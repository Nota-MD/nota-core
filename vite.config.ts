import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";

const version = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
).version as string;

const sourceRoot = fileURLToPath(new URL("./src", import.meta.url));
const editorRoot = fileURLToPath(new URL("./src/editor", import.meta.url));

function walk(directory: string, output: string[] = []): string[] {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(path, output);
    } else if (
      (entry.name.endsWith(".ts") || entry.name.endsWith(".js")) &&
      !entry.name.endsWith(".d.ts")
    ) {
      output.push(path);
    }
  }
  return output;
}

export default defineConfig({
  resolve: {
    alias: [
      {
        find: "@",
        replacement: sourceRoot,
      },
      {
        find: /micromark-extension-math\/lib\/html\.js$/,
        replacement: fileURLToPath(
          new URL("./src/editor/micromark-math-html-placeholder.ts", import.meta.url),
        ),
      },
    ],
  },
  define: {
    __NOTA_CORE_VERSION__: JSON.stringify(version),
  },
  build: {
    outDir: fileURLToPath(new URL("./dist", import.meta.url)),
    emptyOutDir: true,
    target: "es2021",
    cssCodeSplit: false,
    rollupOptions: {
      input: [
        ...walk(editorRoot),
        fileURLToPath(new URL("./src/styles/inline-style.ts", import.meta.url)),
      ],
      preserveEntrySignatures: "exports-only",
      output: {
        format: "es",
        preserveModules: true,
        preserveModulesRoot: sourceRoot,
        entryFileNames: "[name].js",
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
      external(id) {
        if (id.endsWith(".css")) return false;
        if (
          id.startsWith("@oxc-project/runtime/") ||
          id.startsWith("\0@oxc-project+runtime")
        ) {
          return false;
        }
        if (id.startsWith("@/")) return false;
        if (id.startsWith(".") || id.startsWith("/") || id.startsWith("\0")) {
          return false;
        }
        return true;
      },
    },
  },
});
