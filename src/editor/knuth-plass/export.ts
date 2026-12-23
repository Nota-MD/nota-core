import { measureParagraphElement } from "./measure";
import { buildKpItems, solveKp } from "./solver";
import type { KpItem, KpPlan } from "./types";

interface InlineStyle {
  readonly from: number;
  readonly to: number;
  readonly css: string;
}

interface BreakOperation {
  readonly at: number;
  readonly hyphen: boolean;
}

function textNodes(root: HTMLElement): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node = walker.nextNode();
  while (node) {
    if (node.parentElement?.tagName !== "STYLE") nodes.push(node as Text);
    node = walker.nextNode();
  }
  return nodes;
}

function wrapTextRange(
  root: HTMLElement,
  from: number,
  to: number,
  css: string,
): void {
  if (to <= from) return;
  let offset = 0;
  const pieces: Array<{ node: Text; from: number; to: number }> = [];
  for (const node of textNodes(root)) {
    const start = offset;
    offset += node.data.length;
    const localFrom = Math.max(0, from - start);
    const localTo = Math.min(node.data.length, to - start);
    if (localFrom < localTo) pieces.push({ node, from: localFrom, to: localTo });
  }
  for (const piece of pieces) {
    let target = piece.node;
    if (piece.to < target.data.length) target.splitText(piece.to);
    if (piece.from > 0) target = target.splitText(piece.from);
    const span = document.createElement("span");
    span.style.cssText = css;
    target.parentNode?.insertBefore(span, target);
    span.append(target);
  }
}

function textPoint(root: HTMLElement, offset: number): { node: Text; offset: number } | null {
  let consumed = 0;
  for (const node of textNodes(root)) {
    const end = consumed + node.data.length;
    if (offset >= consumed && offset <= end) {
      return { node, offset: offset - consumed };
    }
    consumed = end;
  }
  return null;
}

function insertBreak(root: HTMLElement, operation: BreakOperation): void {
  const point = textPoint(root, operation.at);
  if (!point) return;
  let target = point.node;
  if (point.offset > 0 && point.offset < target.data.length) {
    target = target.splitText(point.offset);
  }
  const marker = document.createElement("span");
  marker.className = "nota-kp-break";
  if (operation.hyphen) {
    const hyphen = document.createElement("span");
    hyphen.className = "nota-kp-hyphen";
    hyphen.textContent = "-";
    marker.append(hyphen);
  }
  marker.append(document.createElement("br"));
  const parent = target.parentNode;
  if (!parent) return;
  if (point.offset === 0) parent.insertBefore(marker, target);
  else parent.insertBefore(marker, target.nextSibling);
}

function itemCss(item: KpItem | undefined, entries: readonly string[]): string {
  if (!item) return "";
  return entries.join("");
}

function applyPlan(root: HTMLElement, plan: KpPlan): void {
  const styles = new Map<number, string[]>();
  const append = (index: number, css: string): void => {
    const existing = styles.get(index);
    if (existing) existing.push(css);
    else styles.set(index, [css]);
  };

  for (const line of plan.lines) {
    for (const [index, adjustment] of line.adjustments) {
      if (Math.abs(adjustment) < 0.001) continue;
      const item = plan.items[index];
      if (item?.kind === "glue" && item.whiteSpace) {
        append(index, `margin-left:${adjustment.toFixed(3)}px;`);
      } else if (
        item?.kind === "glue" &&
        item.width === 0 &&
        item.afterBox !== undefined
      ) {
        append(item.afterBox, `margin-right:${adjustment.toFixed(3)}px;`);
      } else if (item?.kind === "box" && item.compress) {
        append(index, `margin-${item.compress}:${adjustment.toFixed(3)}px;`);
      }
    }

    if (line.end > line.start) {
      const hangingIndex = line.end - 1;
      const hanging = plan.items[hangingIndex];
      if (hanging?.kind === "box" && (hanging.hangRight ?? 0) > 0.001) {
        append(hangingIndex, `margin-right:-${hanging.hangRight!.toFixed(3)}px;`);
      }
    }

    if (line.breakItem >= 0) {
      const item = plan.items[line.breakItem];
      if (item?.kind === "glue" && item.whiteSpace && item.width > 0) {
        append(line.breakItem, `margin-left:-${item.width.toFixed(3)}px;`);
      }
    }
  }

  const ranges: InlineStyle[] = [];
  for (const [index, entries] of styles) {
    const item = plan.items[index];
    if (!item || item.to <= item.from) continue;
    const css = itemCss(item, entries);
    if (css) ranges.push({ from: item.from, to: item.to, css });
  }
  ranges.sort((left, right) => right.to - left.to);
  for (const range of ranges) wrapTextRange(root, range.from, range.to, range.css);

  const breaks: BreakOperation[] = [];
  for (const line of plan.lines) {
    if (line.breakItem < 0) continue;
    const item = plan.items[line.breakItem];
    if (!item || item.kind === "box") continue;
    breaks.push({
      at: item.to,
      hyphen: item.kind === "discretionary",
    });
  }
  breaks.sort((left, right) => right.at - left.at);
  for (const operation of breaks) insertBreak(root, operation);

  root.classList.add("nota-kp-export");
  root.style.setProperty("white-space", "pre");
  root.style.setProperty("overflow-wrap", "normal");
  root.style.setProperty("word-break", "normal");
  root.style.setProperty("text-align", "left");
  root.style.setProperty("text-align-last", "left");
  root.style.setProperty("hyphens", "none");
  root.style.setProperty("text-wrap", "nowrap");
  root.style.setProperty("word-spacing", "normal");
  root.style.setProperty("font-kerning", "normal");
  root.style.setProperty("font-variant-ligatures", "common-ligatures contextual");
  root.style.setProperty("font-feature-settings", '"liga" 1, "clig" 1');
}

export function applyKnuthPlassExport(
  prose: Element,
  contentWidth: number,
): void {
  for (const child of Array.from(prose.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (!/^(P|H[1-6])$/.test(child.tagName)) continue;
    const measured = measureParagraphElement(child, contentWidth);
    if (!measured) continue;
    const plan = solveKp(
      buildKpItems(measured.units),
      measured.contentWidth,
      measured.firstIndent,
      measured.alignment,
    );
    if (plan && plan.lines.length > 0) applyPlan(child, plan);
  }
}
