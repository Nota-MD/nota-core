










import type { Node as PMNode } from "@milkdown/kit/prose/model";
import {
  Plugin,
  PluginKey,
  TextSelection,
  type Command,
  type EditorState,
  type Transaction,
} from "@milkdown/kit/prose/state";
import { liftListItem } from "@milkdown/kit/prose/schema-list";
import { deleteTable, findTable } from "@milkdown/kit/prose/tables";
import { $prose, $shortcut } from "@milkdown/kit/utils";
import { debugEvent } from "./core-host";
import { VIM_ALLOW_STRUCTURE_META } from "./plugin-vim-ops";


export function isInsideBlockquoteBoundary(state: EditorState): boolean {
  const { selection } = state;
  if (!selection.empty) return false;
  const $from = selection.$from;
  const emptyLine = $from.parent.isTextblock &&
    $from.parent.content.size === 0 &&
    $from.parentOffset === 0;
  if (!emptyLine && $from.parentOffset !== 0) return false;
  const quoteDepth = nearestBlockquoteDepth($from);
  if (quoteDepth === null) return false;
  if (!emptyLine && $from.index(quoteDepth) !== 0) return false;
  return true;
}

function nearestBlockquoteDepth(
  position: EditorState["selection"]["$from"],
): number | null {
  for (let layer = position.depth - 1; layer >= 1; layer -= 1) {
    const name = position.node(layer).type.name;
    if (name === "blockquote") return layer;
    if (
      name === "list_item" ||
      name === "table_cell" ||
      name === "table_header"
    ) {
      return null;
    }
  }
  return null;
}


export function exitEmptyListItem(
  state: EditorState,
  dispatch?: (tr: Transaction) => void,
): boolean {
  const { selection } = state;
  if (!selection.empty || selection.$from.parent.content.size !== 0) return false;
  const $from = selection.$from;
  let depth = $from.depth;
  while (depth > 0 && $from.node(depth).type.name !== "list_item") depth--;
  if (depth === 0) return false;
  return liftListItem($from.node(depth).type)(state, dispatch);
}








export function exitEmptyBlockquoteAtStart(
  state: EditorState,
  dispatch?: (tr: Transaction) => void,
): boolean {
  if (!isInsideBlockquoteBoundary(state)) return false;
  if (!dispatch) return true;

  let current = state;
  let changed = false;
  for (let attempt = 0; attempt < 32; attempt += 1) {
    if (!isInsideBlockquoteBoundary(current)) break;
    const output = exitOneBlockquote(current);
    if (!output) break;
    output.setMeta(VIM_ALLOW_STRUCTURE_META, true);
    dispatch(output);
    changed = true;
    current = current.apply(output);
  }
  return changed;
}

function exitOneBlockquote(state: EditorState): Transaction | null {
  const { $from } = state.selection;
  const quoteDepth = nearestBlockquoteDepth($from);
  if (quoteDepth === null) return null;
  const quote = $from.node(quoteDepth);
  const quoteStart = $from.before(quoteDepth);
  const quoteEnd = quoteStart + quote.nodeSize;
  const childIndex = $from.index(quoteDepth);
  const child = $from.parent;
  const childStart = $from.before($from.depth);
  const paragraph = state.schema.nodes.paragraph;
  const firstLine = quote.firstChild?.textContent.trim() ?? "";
  const quoteParent = quoteDepth > 1 ? $from.node(quoteDepth - 1) : null;
  const quoteIndex = quoteDepth > 1 ? $from.index(quoteDepth - 1) : -1;
  const leadingPlaceholder =
    quoteParent?.type.name === "list_item" &&
    quoteIndex === 1 &&
    quoteParent.child(0).type.name === "paragraph" &&
    quoteParent.child(0).content.size === 0
      ? quoteParent.child(0)
      : null;
  const replacementStart = leadingPlaceholder
    ? quoteStart - leadingPlaceholder.nodeSize
    : quoteStart;
  const markerOnlyAlert =
    child.content.size === 0 &&
    quote.childCount === 2 &&
    /^\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/.test(firstLine) &&
    childIndex === 1;

  if (markerOnlyAlert && paragraph) {
    const tr = state.tr.replaceWith(
      replacementStart,
      quoteEnd,
      paragraph.create(),
    );
    tr.setSelection(TextSelection.create(tr.doc, replacementStart + 1));
    return tr.scrollIntoView();
  }

  if (quote.childCount === 1) {
    const tr = state.tr.replaceWith(replacementStart, quoteEnd, quote.content);
    tr.setSelection(
      TextSelection.near(tr.doc.resolve(replacementStart + 1), 1),
    );
    return tr.scrollIntoView();
  }

  if (child.content.size === 0) {
    const tr = state.tr.delete(childStart, childStart + child.nodeSize);
    const quoteEndAfter = tr.mapping.map(quoteEnd, 1);
    tr.insert(quoteEndAfter, child);
    tr.setSelection(TextSelection.create(tr.doc, quoteEndAfter + 1));
    return tr.scrollIntoView();
  }

  if (childIndex !== 0) return null;
  const tr = state.tr.delete(childStart, childStart + child.nodeSize);
  const quoteStartAfter = tr.mapping.map(quoteStart, -1);
  tr.insert(quoteStartAfter, child);
  tr.setSelection(TextSelection.create(tr.doc, quoteStartAfter + 1));
  return tr.scrollIntoView();
}

/** Turn an empty paragraph containing only `>` into a blockquote. */
export function quoteFromTypedPrefix(
  state: EditorState,
  dispatch?: (tr: Transaction) => void,
): boolean {
  const { selection } = state;
  if (!selection.empty) return false;
  const { $from } = selection;
  if (!$from.parent.isTextblock || $from.parent.textContent !== ">") return false;
  if ($from.parentOffset !== 1) return false;
  if (!$from.parent.type.name.startsWith("paragraph")) return false;

  const blockquote = state.schema.nodes.blockquote;
  const paragraph = state.schema.nodes.paragraph?.createAndFill();
  if (!blockquote || !paragraph) return false;
  if (!dispatch) return true;

  const from = $from.before($from.depth);
  const to = $from.after($from.depth);
  const tr = state.tr.replaceWith(
    from,
    to,
    blockquote.create(null, paragraph),
  );
  tr.setSelection(TextSelection.create(tr.doc, from + 2));
  tr.scrollIntoView();
  dispatch(tr);
  return true;
}


function nodeAsEmpty(node: PMNode): boolean {
  if (node.isText) return node.text?.trim() === "";
  if (node.isLeaf) return false;
  let emptyValue = true;
  node.forEach((child3) => {
    if (!nodeAsEmpty(child3)) emptyValue = false;
  });
  return emptyValue;
}


export function atEmptyTableCellOpenHead(state: EditorState): boolean {
  const { selection } = state;
  if (!selection.empty || selection.$from.parentOffset !== 0) return false;
  if (selection.$from.parent.content.size !== 0) return false;
  const table2 = findTable(selection.$from);
  return table2 !== null && nodeAsEmpty(table2.node);
}


export function deleteEmptyTable(
  state: EditorState,
  dispatch?: (tr: Transaction) => void,
): boolean {
  if (!atEmptyTableCellOpenHead(state)) return false;
  return deleteTable(state, dispatch
    ? (tr) => {
        tr.setMeta(VIM_ALLOW_STRUCTURE_META, true);
        dispatch(tr);
      }
    : undefined);
}

export const blockContainerKeypress = $prose(
  () =>
    new Plugin({
      key: new PluginKey("nota-block-container-keys"),
      props: {
        handleKeyDown: (view, event) => {
          if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
            return false;
          }
          if (event.key === " " && !event.shiftKey) {
            if (!isInsideBlockquoteBoundary(view.state)) {
              if (!quoteFromTypedPrefix(view.state, (tr) => view.dispatch(tr))) {
                return false;
              }
              event.preventDefault();
              return true;
            }
            event.preventDefault();
            exitEmptyBlockquoteAtStart(view.state, (tr) => view.dispatch(tr));
            return true;
          }
          if (event.key === "Backspace" && !event.shiftKey) {
            if (isInsideBlockquoteBoundary(view.state)) {
              debugEvent("editor", "blockquote backspace accepted", {
                depth: view.state.selection.$from.depth,
              });
              event.preventDefault();
              return exitEmptyBlockquoteAtStart(view.state, (tr) => view.dispatch(tr));
            }
            if (!atEmptyTableCellOpenHead(view.state)) return false;
            event.preventDefault();
            return deleteEmptyTable(view.state, (tr) => view.dispatch(tr));
          }
          if (event.key === "Enter" && !event.shiftKey) {
            return exitEmptyListItem(view.state, (tr) => view.dispatch(tr));
          }
          return false;
        },
      },
    }),
);

export const insertHardLineBreak: Command = (state, dispatch) => {
  if (!(state.selection instanceof TextSelection)) return false;
  const hardbreak = state.schema.nodes.hardbreak;
  if (!hardbreak) return false;
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth -= 1) {
    const name = $from.node(depth).type.name;
    if (name === "table" || name === "code_block") return false;
  }
  if (dispatch) {
    dispatch(
      state.tr
        .setMeta("hardbreak", true)
        .replaceSelectionWith(hardbreak.create({ isInline: true }), false)
        .scrollIntoView(),
    );
  }
  return true;
};

export const hardLineBreakKeymap = $shortcut(() => ({
  "Shift-Enter": {
    key: "Shift-Enter",
    onRun: () => insertHardLineBreak,
    priority: 130,
  },
}));
