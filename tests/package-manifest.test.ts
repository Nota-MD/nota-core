import { readFileSync } from "node:fs";

let pass = 0;
let fail = 0;

function testCase(name: string, body: () => void): void {
  try {
    body();
    pass += 1;
    console.log(`  PASS ${name}`);
  } catch (error) {
    fail += 1;
    console.log(`  FAIL ${name}`);
    console.log(`       ${error instanceof Error ? error.message : String(error)}`);
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const read = (path: string) => readFileSync(path, "utf8");
const manifest = JSON.parse(read("package.json")) as {
  version?: string;
  exports?: Record<string, unknown>;
  files?: string[];
  publishConfig?: { access?: string };
};

console.log("\n[Core package manifest]");

testCase("the package embeds its own manifest version", () => {
  const vite = read("vite.config.ts");
  assert(
    vite.includes('new URL("./package.json", import.meta.url)'),
    "the Core build does not read its own package version",
  );
  assert(
    !vite.includes('new URL("../../package.json", import.meta.url)'),
    "the Core build still reads a parent repository version",
  );
});

testCase("the package publishes all public runtime entry points", () => {
  assert(
    manifest.publishConfig?.access === "public",
    "the scoped package does not declare public access",
  );
  assert(
    typeof manifest.exports?.["./inline-style"] === "object",
    "the inline-style entry point is missing",
  );
  assert(
    typeof manifest.exports?.["./editor/*"] === "object",
    "the editor subpath export is missing",
  );
  assert(
    typeof manifest.exports?.["./editor.css"] === "string",
    "the bundled editor stylesheet export is missing",
  );
});

testCase("the npm package includes its required notices and source", () => {
  for (const file of ["dist", "src", "README.md", "LICENSE", "THIRD-PARTY.md"]) {
    assert(manifest.files?.includes(file), `the package omits ${file}`);
  }
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exitCode = 1;
