#!/usr/bin/env node

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const styles = resolve(root, "src/styles");
const output = resolve(root, "dist");

const editorFiles = [
  "editor.css",
  "editor-inline.css",
  "editor-blocks.css",
  "code-block.css",
  "marks.css",
  "diagram.css",
  "math.css",
  "video.css",
  "github-alert.css",
];

const base = readFileSync(resolve(styles, "theme/base.css"), "utf8");
const editor = editorFiles
  .map((file) => readFileSync(resolve(styles, file), "utf8"))
  .join("\n");

mkdirSync(output, { recursive: true });
writeFileSync(resolve(output, "base.css"), base);
writeFileSync(resolve(output, "editor.css"), editor);
writeFileSync(resolve(output, "nota-core.css"), `${base}\n${editor}`);

console.log("Wrote dist/base.css, dist/editor.css and dist/nota-core.css");
