import { hardbreakSchema } from "@milkdown/kit/preset/commonmark";

/**
 * A soft line break is stored as a hardbreak node with `isInline: true`.
 * Its Markdown serializer already emits one plain newline; render it as a
 * real `<br>` so a single source newline stays inside the same paragraph.
 * DOM parsing must read the marker back; otherwise a clipboard/HTML roundtrip
 * silently turns a soft break into a hard break and serializes `\\\n`.
 */
export const hardbreakSchemaWithSoftBreak = hardbreakSchema.extendSchema(
  (previous) => (ctx) => {
    const original = previous(ctx);
    return {
      ...original,
      parseDOM: [
        {
          tag: "br",
          getAttrs: (dom) => ({
            isInline:
              typeof dom !== "string" &&
              "getAttribute" in dom &&
              dom.getAttribute("data-is-inline") === "true",
          }),
        },
        {
          tag: 'span[data-type="hardbreak"]',
          getAttrs: () => ({ isInline: true }),
        },
      ],
      toDOM: (node) => [
        "br",
        {
          "data-type": "hardbreak",
          "data-is-inline": String(node.attrs.isInline),
        },
      ],
    };
  },
);
