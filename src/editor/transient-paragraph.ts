import type { Node as PMNode } from "@milkdown/kit/prose/model";
import {
  Plugin,
  PluginKey,
  type EditorState,
  type Transaction,
} from "@milkdown/kit/prose/state";
import type { EditorView } from "prosemirror-view";
import { $prose } from "@milkdown/kit/utils";

/**
 * Paragraphs inserted only as a keyboard landing spot between adjacent block
 * surfaces stay virtual while the caret is inside them. Moving the caret away
 * removes them; typing into one commits it as a normal paragraph.
 */
export const TRANSIENT_PARAGRAPH_ATTR = "transient";

interface TransientEntry {
  node: PMNode;
  pos: number;
}

function transientEntries(doc: PMNode): TransientEntry[] {
  const entries: TransientEntry[] = [];
  doc.descendants((node, pos) => {
    if (
      node.type.name === "paragraph" &&
      node.attrs[TRANSIENT_PARAGRAPH_ATTR] === true
    ) {
      entries.push({ node, pos });
      return false;
    }
    return true;
  });
  return entries;
}

function selectionInside(
  state: EditorState,
  pos: number,
  node: PMNode,
): boolean {
  const from = pos + 1;
  const to = pos + node.nodeSize - 1;
  return state.selection.from <= to && state.selection.to >= from;
}

function transientTransaction(state: EditorState): Transaction | null {
  const entries = transientEntries(state.doc);
  if (entries.length === 0) return null;
  const tr = state.tr;
  let changed = false;
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (!entry) continue;
    const { node, pos } = entry;
    if (node.content.size > 0) {
      tr.setNodeMarkup(pos, undefined, {
        ...node.attrs,
        [TRANSIENT_PARAGRAPH_ATTR]: false,
      });
      changed = true;
      continue;
    }
    if (selectionInside(state, pos, node)) continue;
    tr.delete(pos, pos + node.nodeSize);
    changed = true;
  }
  return changed ? tr.setMeta("addToHistory", false) : null;
}

function removeEmptyTransientParagraphs(view: EditorView): void {
  const entries = transientEntries(view.state.doc).filter(
    ({ node }) => node.content.size === 0,
  );
  if (entries.length === 0) return;
  const tr = view.state.tr;
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (!entry) continue;
    tr.delete(entry.pos, entry.pos + entry.node.nodeSize);
  }
  view.dispatch(tr.setMeta("addToHistory", false));
}

export function createTransientParagraphPlugin(): Plugin<void> {
  return new Plugin<void>({
    key: new PluginKey("nota-transient-paragraph"),
    appendTransaction: (_transactions, _oldState, state) =>
      transientTransaction(state),
    view: (editorView) => {
      const ownerDocument = editorView.dom.ownerDocument;
      const onFocusIn = (event: FocusEvent) => {
        const target = event.target;
        if (!(target instanceof Node) || target === editorView.dom) return;
        queueMicrotask(() => {
          if (editorView.isDestroyed || !editorView.dom.isConnected) return;
          if (ownerDocument.activeElement === editorView.dom) return;
          removeEmptyTransientParagraphs(editorView);
        });
      };
      ownerDocument.addEventListener("focusin", onFocusIn, true);
      return {
        destroy: () =>
          ownerDocument.removeEventListener("focusin", onFocusIn, true),
      };
    },
  });
}

export const transientParagraphPlugin = $prose(() =>
  createTransientParagraphPlugin(),
);
