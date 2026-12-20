import { readFileSync } from "node:fs";

import { mermaidErrorDiagramSpec } from "../src/editor/mermaid-error-diagram";

let passed = 0;
let failed = 0;

function testCase(name: string, body: () => void): void {
  try {
    body();
    passed++;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed++;
    console.log(`  FAIL ${name}`);
    console.log(`       ${error instanceof Error ? error.message : String(error)}`);
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const packageVersion = (
  JSON.parse(readFileSync("node_modules/mermaid/package.json", "utf8")) as { version: string }
).version;

console.log("\n[Mermaid 11 native error diagram]");

testCase("keeps the upstream Mermaid 11 geometry and native display size", () => {
  const spec = mermaidErrorDiagramSpec();
  assert(spec.viewBoxWidth === 2412, "error diagram width changed from Mermaid 11");
  assert(spec.viewBoxHeight === 512, "error diagram height changed from Mermaid 11");
  assert(spec.maxWidth === 512, "error diagram no longer uses Mermaid 11 max-width");
  assert(spec.paths.length === 6, "the classic Mermaid bomb is missing path segments");
  assert(
    spec.paths.every((path) => path.startsWith("m")),
    "the classic Mermaid bomb paths are malformed",
  );
});

testCase("keeps the upstream labels and reports the active Mermaid version", () => {
  const spec = mermaidErrorDiagramSpec();
  assert(spec.texts.length === 2, "native error diagram labels changed");
  assert(
    spec.texts[0]?.text === "Syntax error in text" &&
      spec.texts[0].x === 1440 &&
      spec.texts[0].y === 250 &&
      spec.texts[0].fontSize === "150px",
    "native error title geometry changed",
  );
  assert(
    spec.texts[1]?.text === `mermaid version ${packageVersion}` &&
      spec.texts[1].x === 1250 &&
      spec.texts[1].y === 400 &&
      spec.texts[1].fontSize === "100px",
    "native error version label geometry changed",
  );
});

testCase("isolates the compatibility renderer from the Mermaid 13 integration", () => {
  const render = readFileSync("src/editor/diagram-render.ts", "utf8");
  assert(
    render.includes('from "@/editor/mermaid-error-diagram"') &&
      render.includes("mermaidErrorDiagramSvg(clearMessage, editNumber)"),
    "Mermaid render failures do not use the dedicated compatibility module",
  );
  assert(
    !render.includes("errorBombPaths") && !render.includes("diagramErrorLines"),
    "the Mermaid 11 bomb still lives inside the Mermaid 13 render path",
  );
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
