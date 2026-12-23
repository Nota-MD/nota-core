import { readFileSync } from "node:fs";

import { Schema } from "@milkdown/kit/prose/model";
import type { Node as PMNode } from "@milkdown/kit/prose/model";
import { EditorState, NodeSelection, TextSelection } from "@milkdown/kit/prose/state";
import { addListNodes } from "@milkdown/kit/prose/schema-list";

import {
  createTransientParagraphPlugin,
  TRANSIENT_PARAGRAPH_ATTR,
} from "../src/editor/transient-paragraph";
import {
  BlockSurfaceRenderScheduler,
  bindCompositionSafeTextInput,
  blockSurfaceExitTransaction,
  isCompositionInputType,
  keyboardEntryPosition,
  removeBlockSurfaceNode,
  writeBlockSurfaceSource,
} from "../src/editor/block-surface";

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
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function truth(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

const base = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: {
      group: "block",
      content: "inline*",
      attrs: { [TRANSIENT_PARAGRAPH_ATTR]: { default: false } },
    },
    blockquote: { group: "block", content: "block+", defining: true },
    code_block: { group: "block", content: "text*", marks: "" },
    math_block: {
      group: "block",
      atom: true,
      attrs: { value: { default: "" } },
    },
    diagram: {
      group: "block",
      atom: true,
      attrs: { value: { default: "" }, language: { default: "mermaid" } },
    },
    text: { group: "inline" },
  },
  marks: {},
});
const schema = new Schema({
  nodes: addListNodes(base.spec.nodes, "paragraph block*", "block"),
  marks: {},
});

const paragraph = (text = ""): PMNode =>
  schema.nodes.paragraph.create(null, text ? schema.text(text) : null);
const code = (text = ""): PMNode =>
  schema.nodes.code_block.create(null, text ? schema.text(text) : null);
const math = (): PMNode => schema.nodes.math_block.create();
const diagram = (): PMNode => schema.nodes.diagram.create();
const doc = (...nodes: PMNode[]): PMNode => schema.nodes.doc.create(null, nodes);
const stateAt = (document: PMNode, position: number): EditorState =>
  EditorState.create({
    schema,
    doc: document,
    selection: TextSelection.near(document.resolve(position)),
  });

console.log("\n【Unified block surfaces】");

testCase("math and diagram blocks are entered from adjacent paragraphs", () => {
  const mathDoc = doc(math(), paragraph("below"));
  const fromBelow = stateAt(mathDoc, 2);
  equal(keyboardEntryPosition(fromBelow, "ArrowUp"), 0, "ArrowUp into math");
  equal(keyboardEntryPosition(fromBelow, "ArrowLeft"), 0, "ArrowLeft into math");

  const diagramDoc = doc(paragraph("above"), diagram());
  const above = EditorState.create({
    schema,
    doc: diagramDoc,
    selection: TextSelection.create(diagramDoc, 6),
  });
  equal(keyboardEntryPosition(above, "ArrowDown"), 7, "ArrowDown into diagram");
});

testCase("exiting between adjacent code blocks inserts a paragraph", () => {
  const first = code("a");
  const document = doc(first, code("b"));
  const state = EditorState.create({
    schema,
    doc: document,
    selection: TextSelection.create(document, 1),
  });
  const transaction = blockSurfaceExitTransaction(state, 0, first, "after");
  truth(transaction, "exit transaction was not created");
  const next = state.apply(transaction);
  equal(next.doc.childCount, 3, "paragraph count");
  equal(next.doc.child(0).type.name, "code_block", "first block");
  equal(next.doc.child(1).type.name, "paragraph", "inserted block");
  equal(next.doc.child(1).attrs[TRANSIENT_PARAGRAPH_ATTR], true, "separator is transient");
  equal(next.doc.child(2).type.name, "code_block", "second block");
  equal(next.selection.$from.parent.type.name, "paragraph", "selection parent");
});

testCase("leaving a transient separator removes it", () => {
  const first = code("a");
  const document = doc(first, code("b"));
  const plugin = createTransientParagraphPlugin();
  let state = EditorState.create({
    schema,
    doc: document,
    selection: TextSelection.create(document, 1),
    plugins: [plugin],
  });
  const exit = blockSurfaceExitTransaction(state, 0, first, "after");
  truth(exit, "exit transaction was not created");
  state = state.applyTransaction(exit).state;
  equal(state.doc.childCount, 3, "transient separator was not inserted");

  const secondStart = state.doc.child(0).nodeSize + state.doc.child(1).nodeSize;
  state = state.applyTransaction(
    state.tr.setSelection(TextSelection.create(state.doc, secondStart + 1)),
  ).state;
  equal(state.doc.childCount, 2, "transient separator survived leaving it");
  equal(state.doc.child(1).type.name, "code_block", "second code block moved");
});

testCase("typing into a transient separator commits the paragraph", () => {
  const first = code("a");
  const document = doc(first, code("b"));
  const plugin = createTransientParagraphPlugin();
  let state = EditorState.create({
    schema,
    doc: document,
    selection: TextSelection.create(document, 1),
    plugins: [plugin],
  });
  const exit = blockSurfaceExitTransaction(state, 0, first, "after");
  truth(exit, "exit transaction was not created");
  state = state.applyTransaction(exit).state;
  state = state.applyTransaction(
    state.tr.insertText("note", state.selection.from),
  ).state;
  equal(state.doc.childCount, 3, "typed paragraph was removed");
  equal(state.doc.child(1).textContent, "note", "typed text was lost");
  equal(state.doc.child(1).attrs[TRANSIENT_PARAGRAPH_ATTR], false, "typed paragraph stayed transient");

  const secondStart = state.doc.child(0).nodeSize + state.doc.child(1).nodeSize;
  state = state.applyTransaction(
    state.tr.setSelection(TextSelection.create(state.doc, secondStart + 1)),
  ).state;
  equal(state.doc.childCount, 3, "committed paragraph disappeared after leaving");
});

testCase("exiting a block inside a list item stays inside that list item", () => {
  const item = schema.nodes.list_item.create(null, [paragraph("p"), code("c")]);
  const list = schema.nodes.bullet_list.create(null, item);
  const document = doc(list);
  const state = stateAt(document, 6);
  const codePosition = 5;
  const node = document.nodeAt(codePosition);
  truth(node, "code block is missing");
  const transaction = blockSurfaceExitTransaction(
    state,
    codePosition,
    node,
    "after",
  );
  truth(transaction, "nested exit transaction was not created");
  const next = state.apply(transaction);
  equal(next.doc.childCount, 1, "list unexpectedly left the document root");
  equal(next.doc.child(0).type.name, "bullet_list", "list preserved");
  const nextItem = next.doc.child(0).firstChild;
  equal(nextItem?.childCount, 3, "paragraph inserted inside list item");
  equal(nextItem?.lastChild?.type.name, "paragraph", "trailing paragraph");
});

testCase("the shared writer updates both text and attrs-backed surfaces", () => {
  const document = doc(code("old"), math(), diagram());
  const transaction = EditorState.create({ schema, doc: document }).tr;
  equal(
    writeBlockSurfaceSource(transaction, 0, document.child(0), "new"),
    true,
    "code write",
  );
  equal(
    writeBlockSurfaceSource(transaction, 5, document.child(1), "x^2"),
    true,
    "math write",
  );
  equal(
    writeBlockSurfaceSource(transaction, 6, document.child(2), "graph TD"),
    true,
    "diagram write",
  );
  equal(transaction.doc.child(0).textContent, "new", "code source");
  equal(transaction.doc.child(1).attrs.value, "x^2", "math source");
  equal(transaction.doc.child(2).attrs.value, "graph TD", "diagram source");
});

testCase("composition input types are identified for deferred block commits", () => {
  equal(isCompositionInputType("insertCompositionText"), true, "insertCompositionText");
  equal(isCompositionInputType("deleteCompositionText"), true, "deleteCompositionText");
  equal(isCompositionInputType("insertFromComposition"), true, "insertFromComposition");
  equal(isCompositionInputType("insertText"), false, "ordinary insertText");
  equal(isCompositionInputType(undefined), false, "missing input type");
});

async function asyncCase(name: string, body: () => Promise<void>): Promise<void> {
  try {
    await body();
    pass += 1;
    console.log(`  ✔ ${name}`);
  } catch (error) {
    fail += 1;
    console.log(`  ✘ ${name}`);
    console.log(`      ${error instanceof Error ? error.message : String(error)}`);
  }
}

class FakeTextInput extends EventTarget {
  value = "";
  selectionStart = 0;
  selectionEnd = 0;
}

function compositionInput(input: FakeTextInput, inputType: string): Event {
  const event = new Event("input");
  Object.defineProperty(event, "inputType", { value: inputType });
  Object.defineProperty(event, "isComposing", { value: true });
  return event;
}

await asyncCase("bootstrap block inputs commit only after composition ends", async () => {
  const input = new FakeTextInput();
  const updates: string[] = [];
  const commits: string[] = [];
  const unbind = bindCompositionSafeTextInput(
    input as unknown as HTMLInputElement,
    {
      onUpdate: (value) => updates.push(value),
      onCommit: (value, cursor) => commits.push(`${value}@${cursor}`),
    },
  );
  input.dispatchEvent(new Event("compositionstart"));
  input.value = "ni";
  input.dispatchEvent(compositionInput(input, "insertCompositionText"));
  equal(updates.at(-1), "ni", "live composition value");
  equal(commits.length, 0, "composition must not commit early");
  input.value = "你";
  input.selectionStart = 1;
  input.selectionEnd = 1;
  input.dispatchEvent(new Event("compositionend"));
  await new Promise((resolve) => setTimeout(resolve, 5));
  equal(commits.length, 1, "one commit after composition end");
  equal(commits[0], "你@1", "committed composition text");
  unbind();
});

await asyncCase("block render schedules coalesce and discard stale results", async () => {
  const scheduler = new BlockSurfaceRenderScheduler<string>();
  const applied: string[] = [];
  let firstFinished = false;
  scheduler.schedule({
    key: "first",
    delayMs: 0,
    render: async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
      firstFinished = true;
      return "first";
    },
    apply: (value) => applied.push(value),
  });
  scheduler.schedule({
    key: "second",
    delayMs: 0,
    render: async () => "second",
    apply: (value) => applied.push(value),
  });
  await scheduler.flush();
  await new Promise((resolve) => setTimeout(resolve, 40));
  equal(firstFinished, true, "first render did not finish");
  equal(JSON.stringify(applied), JSON.stringify(["second"]), "stale render leaked into the preview");
  scheduler.dispose();
});

testCase("removing an empty block deletes it and keeps the document valid", () => {
  const middleDocument = doc(paragraph("before"), code(""), paragraph("after"));
  const view = {
    state: EditorState.create({
      schema,
      doc: middleDocument,
      selection: TextSelection.create(middleDocument, 1),
    }),
    dispatch(transaction: ReturnType<EditorState["tr"]["constructor"]> extends never ? never : any) {
      this.state = this.state.apply(transaction);
    },
    focus() {},
  };
  const codePosition = paragraph("before").nodeSize;
  truth(
    removeBlockSurfaceNode(view as never, codePosition, "code_block"),
    "block removal returned false",
  );
  equal(view.state.doc.childCount, 2, "middle empty code block was not removed");
  equal(view.state.doc.child(0).textContent, "before", "previous paragraph changed");
  equal(view.state.doc.child(1).textContent, "after", "next paragraph changed");

  const onlyDocument = doc(diagram());
  const only = {
    state: EditorState.create({
      schema,
      doc: onlyDocument,
      selection: NodeSelection.create(onlyDocument, 0),
    }),
    dispatch(transaction: any) {
      this.state = this.state.apply(transaction);
    },
    focus() {},
  };
  truth(
    removeBlockSurfaceNode(only as never, 0, "diagram"),
    "sole block removal returned false",
  );
  equal(only.state.doc.childCount, 1, "sole block did not leave one child");
  equal(only.state.doc.child(0).type.name, "paragraph", "sole block was not replaced by a paragraph");
});

testCase("CodeMirror block editors defer IME commits and reuse unchanged Vim config", () => {
  const editor = readFileSync("src/editor/code-block-cm.ts", "utf8");
  const vim = readFileSync("src/editor/code-vim.ts", "utf8");
  truth(
    editor.includes("composingText || u.view.composing"),
    "CodeMirror commits text during IME composition",
  );
  truth(
    editor.includes('view.contentDOM.addEventListener("compositionend", compositionEnd, true)'),
    "CodeMirror block editors do not listen for compositionend",
  );
  truth(
    editor.includes('key: "Mod-Enter"') && editor.includes("target.state.doc.length === 0"),
    "empty or explicit code-block exit key was removed",
  );
  truth(
    vim.includes("if (sameVimConfig(this.config, config)) return;"),
    "unchanged Vim configuration still reconfigures CodeMirror",
  );
});

console.log(`\n通过 ${pass} 条，失败 ${fail} 条`);
if (fail > 0) process.exitCode = 1;
