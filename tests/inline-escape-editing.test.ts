import { Schema } from "@milkdown/kit/prose/model";
import type { MarkType } from "@milkdown/kit/prose/model";
import { EditorState, TextSelection } from "@milkdown/kit/prose/state";

import {
  normalizeInlineBlock,
  serializeInlineBlock,
} from "../src/editor/mark-hint-source";

let passed = 0;
let failed = 0;

function testCase(name: string, body: () => void): void {
  try {
    body();
    passed += 1;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}`);
    console.log(`       ${error instanceof Error ? error.message : String(error)}`);
  }
}

function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

function equal(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const schema = new Schema({
  nodes: {
    text: { group: "inline" },
    paragraph: { group: "block", content: "inline*" },
    notaSyntax: {
      inline: true,
      group: "inline",
      atom: true,
      marks: "",
      attrs: {
        syntax: { default: "" },
        side: { default: "left" },
        symbol: { default: "*" },
      },
    },
    notaEscape: {
      inline: true,
      group: "inline",
      atom: true,
      attrs: { symbol: { default: "\\" } },
    },
    doc: { content: "block+" },
  },
  marks: {
    strong: { attrs: { marker: { default: "*" } } },
    emphasis: { attrs: { marker: { default: "*" } } },
  },
});

const syntax = schema.nodes.notaSyntax!;
const escape = schema.nodes.notaEscape!;
const marks = schema.marks as Record<string, MarkType | undefined>;

function stateFor(children: ReturnType<typeof schema.node>[]): EditorState {
  const doc = schema.node("doc", null, [schema.node("paragraph", null, children)]);
  return EditorState.create({
    schema,
    doc,
    selection: TextSelection.create(doc, 1),
  });
}

function sourceOf(state: EditorState): string {
  const snapshot = serializeInlineBlock(state.doc.firstChild!, syntax, marks);
  assert(snapshot, "the paragraph could not be serialized");
  return snapshot.source;
}

testCase("escape atoms serialize with their original backslash", () => {
  const state = stateFor([
    schema.text("a "),
    escape.create({ symbol: "*" }),
    schema.text("not italic"),
    escape.create({ symbol: "*" }),
  ]);
  equal(sourceOf(state), "a \\*not italic\\*", "escaped source");
});

testCase("normalization turns literal escapes into atoms and keeps them stable", () => {
  const state = stateFor([schema.text("a \\*not italic\\*")]);
  const tr = normalizeInlineBlock(state, syntax, escape);
  assert(tr, "literal escapes were not normalized");
  const next = state.apply(tr);
  let escapes = 0;
  next.doc.descendants((node) => {
    if (node.type === escape) escapes += 1;
  });
  equal(escapes, 2, "escape nodes");
  equal(sourceOf(next), "a \\*not italic\\*", "normalized source");
  const again = normalizeInlineBlock(next, syntax, escape);
  equal(again, null, "already-normalized escapes triggered a rewrite");
});

testCase("a paragraph with escape atoms still promotes new inline marks", () => {
  const state = stateFor([
    escape.create({ symbol: "*" }),
    schema.text("not italic"),
    escape.create({ symbol: "*" }),
    schema.text(" **bold**"),
  ]);
  const tr = normalizeInlineBlock(state, syntax, escape);
  assert(tr, "markdown after an escape atom was not promoted");
  const next = state.apply(tr);
  let strongText = "";
  let escapes = 0;
  next.doc.descendants((node) => {
    if (node.type === escape) escapes += 1;
    if (node.isText && schema.marks.strong!.isInSet(node.marks)) {
      strongText += node.text ?? "";
    }
  });
  equal(escapes, 2, "escape atoms survived the rewrite");
  equal(strongText, "bold", "strong text after normalization");
  equal(
    sourceOf(next),
    "\\*not italic\\* **bold**",
    "escaped and marked source",
  );
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
