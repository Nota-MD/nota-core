import { compositionEndOffset } from "../src/editor/composition-caret";

let pass = 0;
let fail = 0;

function testCase(name: string, body: () => void): void {
  try {
    body();
    pass += 1;
    console.log(`  ✔ ${name}`);
  } catch (error) {
    fail += 1;
    console.log(`  ✘ ${name}`);
    console.log(`      ${error instanceof Error ? error.message : String(error)}`);
  }
}

function equal(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

console.log("\n【IME composition caret】");

testCase("the visible caret stays at the end of the active Chinese preedit", () => {
  equal(
    compositionEndOffset("ni", 0, "ni"),
    2,
    "selection at the preedit start must still display at its end",
  );
  equal(
    compositionEndOffset("你好ni", 2, "ni"),
    4,
    "selection at the start of the second composition",
  );
});

testCase("an empty composition keeps the native selection fallback", () => {
  equal(compositionEndOffset("abc", 1, ""), 1, "native fallback");
  equal(compositionEndOffset("abc", null, ""), 3, "end fallback");
});

console.log(`\n通过 ${pass} 条，失败 ${fail} 条`);
if (fail > 0) process.exitCode = 1;
