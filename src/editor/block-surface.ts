import { Fragment, type Node as PMNode } from "@milkdown/kit/prose/model";
import {
  Plugin,
  PluginKey,
  TextSelection,
  type EditorState,
  type Transaction,
} from "@milkdown/kit/prose/state";
import { $prose } from "@milkdown/kit/utils";
import type { EditorView } from "prosemirror-view";

import { VIM_ALLOW_STRUCTURE_META } from "./plugin-vim-ops";
import { TRANSIENT_PARAGRAPH_ATTR } from "./transient-paragraph";

export type BlockSurfaceName = "code_block" | "math_block" | "diagram";
export type BlockSurfaceExitSide = "before" | "after";

const blockSurfaceNames = new Set<BlockSurfaceName>([
  "code_block",
  "math_block",
  "diagram",
]);

export const blockSurfaceFocusEvent = "nota-block-surface-focus";
export const blockSurfaceCommitDelayMs = 160;

const pendingBlockSurfaceFlushes = new Set<() => void>();
const compositionInputTypes = new Set([
  "insertCompositionText",
  "deleteCompositionText",
  "insertFromComposition",
]);

function setTimerHandle(callback: () => void, delayMs: number): number {
  return globalThis.setTimeout(callback, delayMs) as unknown as number;
}

function clearTimerHandle(timer: number): void {
  globalThis.clearTimeout(timer as unknown as ReturnType<typeof setTimeout>);
}

export function registerBlockSurfaceFlush(flush: () => void): () => void {
  pendingBlockSurfaceFlushes.add(flush);
  return () => pendingBlockSurfaceFlushes.delete(flush);
}

export function flushPendingBlockSurfaceSources(): void {
  for (const flush of [...pendingBlockSurfaceFlushes]) flush();
}

export function isCompositionInputType(inputType?: string): boolean {
  return inputType !== undefined && compositionInputTypes.has(inputType);
}

/**
 * Let the browser and system IME own preedit rendering. Native source controls
 * only report committed text after composition ends.
 */
export function bindCompositionSafeTextInput(
  input: HTMLInputElement | HTMLTextAreaElement,
  events: {
    onUpdate?: (value: string) => void;
    onCommit: (value: string, cursor: number) => void;
  },
): () => void {
  let composing = false;
  let lastCommitted = input.value;
  let timer: number | null = null;

  const commit = (): void => {
    if (composing) return;
    const value = input.value;
    if (value === lastCommitted) return;
    lastCommitted = value;
    events.onCommit(value, input.selectionStart ?? value.length);
  };

  const onInput = (event: Event): void => {
    events.onUpdate?.(input.value);
    const inputEvent = event as InputEvent;
    if (
      composing ||
      inputEvent.isComposing ||
      isCompositionInputType(inputEvent.inputType)
    ) {
      return;
    }
    commit();
  };
  const onCompositionStart = (): void => {
    composing = true;
  };
  const onCompositionEnd = (): void => {
    composing = false;
    if (timer !== null) clearTimerHandle(timer);
    timer = setTimerHandle(() => {
      timer = null;
      commit();
    }, 0);
  };

  input.addEventListener("input", onInput);
  input.addEventListener("compositionstart", onCompositionStart);
  input.addEventListener("compositionend", onCompositionEnd);
  return () => {
    if (timer !== null) {
      clearTimerHandle(timer);
      timer = null;
    }
    input.removeEventListener("input", onInput);
    input.removeEventListener("compositionstart", onCompositionStart);
    input.removeEventListener("compositionend", onCompositionEnd);
  };
}

export function isBlockSurfaceName(name: string): name is BlockSurfaceName {
  return blockSurfaceNames.has(name as BlockSurfaceName);
}

export function readBlockSurfaceSource(node: PMNode): string {
  if (node.type.name === "code_block") return node.textContent;
  const value = node.attrs.value;
  return typeof value === "string" ? value : "";
}

export function writeBlockSurfaceSource(
  transaction: Transaction,
  position: number,
  node: PMNode,
  source: string,
): boolean {
  if (readBlockSurfaceSource(node) === source) return false;
  if (node.type.name === "code_block") {
    const contentStart = position + 1;
    const contentEnd = contentStart + node.content.size;
    if (source) {
      transaction.replaceWith(
        contentStart,
        contentEnd,
        transaction.doc.type.schema.text(source),
      );
    } else if (contentEnd > contentStart) {
      transaction.delete(contentStart, contentEnd);
    }
    return true;
  }
  transaction.setNodeMarkup(position, undefined, {
    ...node.attrs,
    value: source,
  });
  return true;
}

export interface BlockSurfaceSourceWriter {
  accept: (source: string) => void;
  schedule: (source: string, delayMs?: number) => void;
  flush: () => void;
  cancel: () => void;
  committed: () => string;
  pending: () => string | null;
  dispose: () => void;
}

/**
 * One debounced source-to-document writer shared by block-level surfaces.
 *
 * Rendering and editing remain renderer-specific, but document commits use the
 * same timing, stale-source check, and save-time flush path.
 */
export function createBlockSurfaceSourceWriter(options: {
  view: EditorView;
  getPos: () => number | undefined;
  nodeName: BlockSurfaceName;
  initialSource: string;
  delayMs?: number;
  onCommit?: (source: string) => void;
}): BlockSurfaceSourceWriter {
  const { view, getPos, nodeName, onCommit } = options;
  const delayMs = options.delayMs ?? blockSurfaceCommitDelayMs;
  let committedSource = options.initialSource;
  let pendingSource: string | null = null;
  let timer: number | null = null;
  let disposed = false;

  const clearTimer = (): void => {
    if (timer === null) return;
    clearTimerHandle(timer);
    timer = null;
  };

  const flush = (): void => {
    clearTimer();
    if (disposed || pendingSource === null) return;
    const next = pendingSource;
    pendingSource = null;
    const position = getPos();
    if (typeof position !== "number") return;
    const node = view.state.doc.nodeAt(position);
    if (!node || node.type.name !== nodeName) return;
    committedSource = next;
    onCommit?.(next);
    const transaction = view.state.tr;
    if (writeBlockSurfaceSource(transaction, position, node, next)) {
      view.dispatch(transaction);
    }
  };

  const cancel = (): void => {
    clearTimer();
    pendingSource = null;
  };

  const unregister = registerBlockSurfaceFlush(flush);

  return {
    accept: (source) => {
      if (pendingSource === null) committedSource = source;
    },
    schedule: (source, overrideDelay) => {
      if (disposed) return;
      if (source === committedSource) {
        cancel();
        return;
      }
      pendingSource = source;
      clearTimer();
      const wait = overrideDelay ?? delayMs;
      if (wait <= 0) {
        flush();
        return;
      }
      timer = setTimerHandle(flush, wait);
    },
    flush,
    cancel,
    committed: () => committedSource,
    pending: () => pendingSource,
    dispose: () => {
      if (disposed) return;
      flush();
      disposed = true;
      clearTimer();
      unregister();
    },
  };
}

interface ScheduledBlockRender<T> {
  key: string;
  delayMs: number;
  render: () => Promise<T>;
  apply: (value: T) => void;
  discard?: () => void;
}

/**
 * Coalesce expensive block rendering while typing and discard stale results.
 *
 * The previous rendered output stays in the DOM until the latest generation
 * completes, avoiding parse-error flashes for half-typed LaTeX or Mermaid.
 */
export class BlockSurfaceRenderScheduler<T> {
  private timer: number | null = null;
  private pending: ScheduledBlockRender<T> | null = null;
  private generation = 0;
  private active: Promise<void> = Promise.resolve();
  private lastKey = "";
  private disposed = false;

  schedule(task: ScheduledBlockRender<T>): void {
    if (this.disposed) return;
    if (this.pending?.key === task.key || this.lastKey === task.key) return;
    this.cancelTimer();
    this.pending = task;
    if (task.delayMs <= 0) {
      this.active = this.run();
      return;
    }
    this.timer = setTimerHandle(() => {
      this.timer = null;
      this.active = this.run();
    }, task.delayMs);
  }

  flush(): Promise<void> {
    if (this.disposed) return Promise.resolve();
    this.cancelTimer();
    if (this.pending) {
      this.active = this.run();
    }
    return this.active;
  }

  invalidate(): void {
    this.cancelTimer();
    this.pending = null;
    this.lastKey = "";
    this.generation += 1;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.invalidate();
  }

  private cancelTimer(): void {
    if (this.timer === null) return;
    clearTimerHandle(this.timer);
    this.timer = null;
  }

  private async run(): Promise<void> {
    const task = this.pending;
    this.pending = null;
    if (!task || this.disposed) return;
    const generation = ++this.generation;
    try {
      const value = await task.render();
      if (this.disposed || generation !== this.generation) return;
      this.lastKey = task.key;
      task.apply(value);
    } catch {
      if (this.disposed || generation !== this.generation) return;
      task.discard?.();
    }
  }
}

export function blockSurfaceFocusRequest(
  view: EditorView,
  position: number,
): boolean {
  if (position < 0 || position >= view.state.doc.content.size) return false;
  const node = view.state.doc.nodeAt(position);
  if (!node || !isBlockSurfaceName(node.type.name)) return false;
  const dom = view.nodeDOM(position);
  if (!(dom instanceof HTMLElement)) return false;
  dom.dispatchEvent(new Event(blockSurfaceFocusEvent));
  return true;
}

export function keyboardEntryPosition(
  state: EditorState,
  key: string,
): number | null {
  if (
    !state.selection.empty ||
    !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)
  ) {
    return null;
  }
  const { $from } = state.selection;
  if (!$from.parent.isTextblock || $from.parent.type.spec.code) return null;

  if (key === "ArrowDown") {
    const after = $from.after($from.depth);
    const next = state.doc.nodeAt(after);
    return next && isBlockSurfaceName(next.type.name) ? after : null;
  }
  if ($from.depth === 0) return null;
  const before = $from.before($from.depth);

  if (key === "ArrowUp") {
    if (before <= 0) return null;
    const previous = state.doc.resolve(before).nodeBefore;
    if (!previous || !isBlockSurfaceName(previous.type.name)) return null;
    return before - previous.nodeSize;
  }

  if (key === "ArrowLeft") {
    if ($from.parentOffset !== 0 || before <= 0) return null;
    const previous = state.doc.resolve(before).nodeBefore;
    if (!previous || !isBlockSurfaceName(previous.type.name)) return null;
    return before - previous.nodeSize;
  }

  if ($from.parentOffset !== $from.parent.content.size) return null;
  const after = $from.after($from.depth);
  const next = state.doc.nodeAt(after);
  return next && isBlockSurfaceName(next.type.name) ? after : null;
}

export function bootstrapBlockSurfaceExit(
  value: string,
  caret: number,
  key: string,
): BlockSurfaceExitSide | null {
  const atHead =
    caret === 0 && (key === "ArrowLeft" || key === "ArrowUp");
  const atTail =
    caret === value.length && (key === "ArrowRight" || key === "ArrowDown");
  if (atHead) return "before";
  if (atTail) return "after";
  return null;
}

export function moveBootstrapBlockCaret(
  value: string,
  caret: number,
  key: string,
): number {
  if (key === "ArrowLeft") return Math.max(0, caret - 1);
  if (key === "ArrowRight") return Math.min(value.length, caret + 1);
  const lineStart = value.lastIndexOf("\n", Math.max(0, caret - 1)) + 1;
  const column = caret - lineStart;
  if (key === "ArrowUp") {
    if (lineStart === 0) return 0;
    const previousEnd = lineStart - 1;
    const previousStart = value.lastIndexOf("\n", Math.max(0, previousEnd - 1)) + 1;
    return Math.min(previousStart + column, previousEnd);
  }
  if (key === "ArrowDown") {
    const lineEnd = value.indexOf("\n", caret);
    if (lineEnd < 0) return value.length;
    const nextStart = lineEnd + 1;
    const nextEnd = value.indexOf("\n", nextStart);
    return Math.min(nextStart + column, nextEnd < 0 ? value.length : nextEnd);
  }
  return caret;
}

export function clampBlockSurfaceOffset(length: number, offset: number): number {
  return Math.max(0, Math.min(length, offset));
}

export function blockSurfaceSourceEdge(
  doc: { length: number },
  position: number,
): "head" | "tail" | "both" | null {
  const atHead = position <= 0;
  const atTail = position >= doc.length;
  if (atHead && atTail) return "both";
  if (atHead) return "head";
  if (atTail) return "tail";
  return null;
}

/**
 * Move the document caret out of a block surface without changing its parent.
 * A paragraph is inserted between adjacent block surfaces so every block
 * remains reachable with Enter, arrows, and keyboard navigation.
 */
export function blockSurfaceExitTransaction(
  state: EditorState,
  position: number,
  node: PMNode,
  side: BlockSurfaceExitSide,
): Transaction | null {
  const resolved = state.doc.resolve(position);
  const parent = resolved.parent;
  const index = resolved.index();
  const adjacentIndex = side === "before" ? index - 1 : index + 1;
  const adjacent =
    adjacentIndex >= 0 && adjacentIndex < parent.childCount
      ? parent.child(adjacentIndex)
      : null;

  if (
    adjacent?.isTextblock &&
    !adjacent.type.spec.code &&
    !isBlockSurfaceName(adjacent.type.name)
  ) {
    const adjacentStart =
      side === "before"
        ? position - adjacent.nodeSize
        : position + node.nodeSize;
    const caret =
      side === "before"
        ? adjacentStart + adjacent.nodeSize - 1
        : adjacentStart + 1;
    return state.tr.setSelection(TextSelection.create(state.doc, caret));
  }

  const paragraph = state.schema.nodes.paragraph;
  if (paragraph) {
    const insertIndex = side === "before" ? index : index + 1;
    if (parent.canReplaceWith(insertIndex, insertIndex, paragraph)) {
      const boundary =
        side === "before" ? position : position + node.nodeSize;
      const transaction = state.tr.insert(
        boundary,
        paragraph.create({ [TRANSIENT_PARAGRAPH_ATTR]: true }),
      );
      return transaction
        .setSelection(TextSelection.create(transaction.doc, boundary + 1))
        .setMeta("addToHistory", false);
    }
  }

  const boundary = side === "before" ? position : position + node.nodeSize;
  const direction = side === "before" ? -1 : 1;
  const nearby = TextSelection.near(state.doc.resolve(boundary), direction);
  if (nearby.from < position || nearby.from > position + node.nodeSize) {
    return state.tr.setSelection(nearby);
  }
  if (!paragraph) return null;
  const transaction = state.tr.insert(
    boundary,
    paragraph.create({ [TRANSIENT_PARAGRAPH_ATTR]: true }),
  );
  return transaction
    .setSelection(TextSelection.create(transaction.doc, boundary + 1))
    .setMeta("addToHistory", false);
}

/**
 * Remove one empty block surface as a whole. When the parent would otherwise
 * have no block child left, keep an empty paragraph so the document stays
 * valid. Caret movement mirrors ordinary Backspace at a block edge.
 */
export function removeBlockSurfaceNode(
  view: EditorView,
  position: number,
  nodeName: BlockSurfaceName,
): boolean {
  const node = view.state.doc.nodeAt(position);
  if (!node || node.type.name !== nodeName) return false;
  const resolved = view.state.doc.resolve(position);
  const parent = resolved.parent;
  const index = resolved.index();
  const paragraph = view.state.schema.nodes.paragraph;
  const transaction = view.state.tr;
  if (
    parent.childCount === 1 &&
    paragraph &&
    parent.canReplaceWith(index, index + 1, paragraph)
  ) {
    transaction.replaceWith(
      position,
      position + node.nodeSize,
      paragraph.create(),
    );
    transaction.setSelection(TextSelection.create(transaction.doc, position + 1));
  } else {
    transaction.delete(position, position + node.nodeSize);
    const nearby = Math.min(position, transaction.doc.content.size);
    transaction.setSelection(
      TextSelection.near(transaction.doc.resolve(nearby), -1),
    );
  }
  transaction.setMeta(VIM_ALLOW_STRUCTURE_META, true);
  view.dispatch(transaction.scrollIntoView());
  view.focus();
  return true;
}

export function createBlockSurfaceExitNavigator(
  view: EditorView,
  getPos: () => number | undefined,
  nodeName: BlockSurfaceName,
  beforeExit?: () => void,
): { leaveHeadCell: () => void; leaveTailCell: () => void } {
  const leave = (side: BlockSurfaceExitSide) => {
    beforeExit?.();
    const position = getPos();
    if (typeof position !== "number") return;
    const node = view.state.doc.nodeAt(position);
    if (!node || node.type.name !== nodeName) return;
    const transaction = blockSurfaceExitTransaction(
      view.state,
      position,
      node,
      side,
    );
    if (!transaction) return;
    transaction.setMeta(VIM_ALLOW_STRUCTURE_META, true);
    view.dispatch(transaction.scrollIntoView());
    view.focus();
  };
  return {
    leaveHeadCell: () => leave("before"),
    leaveTailCell: () => leave("after"),
  };
}

/**
 * Replace one paragraph with a block node. List items require a leading
 * paragraph in the schema, so a block typed first keeps an empty placeholder
 * before it; the list-item serializer omits that placeholder from Markdown.
 */
export function replaceParagraphWithBlock(
  state: EditorState,
  from: number,
  to: number,
  block: PMNode,
): { position: number; transaction: Transaction } | null {
  const resolved = state.doc.resolve(from);
  const parent = resolved.parent;
  const index = resolved.index();
  if (parent.canReplaceWith(index, index + 1, block.type)) {
    return {
      position: from,
      transaction: state.tr.replaceWith(from, to, block),
    };
  }
  const paragraph = state.schema.nodes.paragraph;
  if (!paragraph || parent.type.name !== "list_item") return null;
  const placeholder = paragraph.create();
  const replacement = Fragment.fromArray([placeholder, block]);
  if (!parent.canReplace(index, index + 1, replacement)) return null;
  return {
    position: from + placeholder.nodeSize,
    transaction: state.tr.replaceWith(from, to, replacement),
  };
}

const bareFencePattern = /^(?:`{3,}|~{3,})$/;

export function createBareFenceBlock(
  state: EditorState,
): { from: number; transaction: Transaction } | null {
  const { $from, empty } = state.selection;
  if (!empty || $from.parent.type.name !== "paragraph") return null;
  if (!bareFencePattern.test($from.parent.textContent)) return null;
  const type = state.schema.nodes.code_block;
  if (!type) return null;
  const from = $from.before($from.depth);
  const to = $from.after($from.depth);
  const result = replaceParagraphWithBlock(state, from, to, type.create());
  if (!result) return null;
  result.transaction.setSelection(
    TextSelection.create(result.transaction.doc, result.position + 1),
  );
  return { from: result.position, transaction: result.transaction };
}

export const blockSurfaceKeyboardEntry = $prose(
  () =>
    new Plugin({
      key: new PluginKey("nota-block-surface-keyboard-entry"),
      view: (editorView) => {
        const onKeyDown = (event: KeyboardEvent) => {
          const target = event.target;
          if (
            target instanceof Element &&
            target.closest(".cm-editor, textarea, input") !== null
          ) {
            return;
          }
          if (
            editorView.composing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            event.shiftKey
          ) {
            return;
          }
          if (event.key === "Enter") {
            const entry = createBareFenceBlock(editorView.state);
            if (!entry) return;
            editorView.dispatch(entry.transaction.scrollIntoView());
            event.preventDefault();
            event.stopPropagation();
            blockSurfaceFocusRequest(editorView, entry.from);
            return;
          }
          const position = keyboardEntryPosition(editorView.state, event.key);
          if (position === null || !blockSurfaceFocusRequest(editorView, position)) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
        };
        editorView.dom.addEventListener("keydown", onKeyDown, true);
        return {
          destroy: () =>
            editorView.dom.removeEventListener("keydown", onKeyDown, true),
        };
      },
    }),
);
