# @nota-md/core

Nota Core is the host-neutral Markdown editor engine used by Nota.

Package page: <https://www.npmjs.com/package/@nota-md/core>

Repository: <https://github.com/nota-md/nota-core>

This repository is the source of truth for the editor engine. The official
Nota desktop shell lives in <https://github.com/nota-md/nota> and consumes
`@nota-md/core` as a package.

## Install

```sh
npm install @nota-md/core
```

Import either the combined stylesheet or the separate baseline and editor
stylesheets:

```ts
import "@nota-md/core/styles.css";
```

```css
@import "@nota-md/core/base.css";
@import "@nota-md/core/editor.css";
```

## Usage

```ts
import {
  createNotaCore,
  type NotaCoreHost,
} from "@nota-md/core";
import "@nota-md/core/styles.css";

const host: NotaCoreHost = {
  translate: (source) => source,
  spellCheck: async () => [],
  imageDataUrl: async (path) => {
    const response = await fetch(path);
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => resolve(String(reader.result)));
      reader.addEventListener("error", () => reject(reader.error));
      reader.readAsDataURL(blob);
    });
  },
};

const editor = await createNotaCore({
  root: document.querySelector("#editor")!,
  initialMarkdown: "# Hello",
  host,
});
```

The package contains the editor and its baseline CSS. File access, native
dialogs, application translations, spell-check engines, plugin installation and
Lua execution belong to the embedding host.

The application plugin platform is not part of Core. Hosts may expose their own
plugin manager and call the public editor API.

## Knuth-Plass typography

Knuth-Plass is applied to editable and read-only WYSIWYG paragraphs. English
words use the Liang en-US hyphenation patterns as discretionary penalties,
CJK text keeps kinsoku break rules, and full-width punctuation can compress or
hang at the line end.

Kerning and common ligatures remain enabled. A shaped box is measured as a
whole with the browser canvas, so kerning and ligatures inside that box match
rendering. Kerning across separate boxes is not modeled because CSS cannot
expose pair adjustments; the solver treats the box boundary as a new shaping
run. Hyphenation adds a discretionary box boundary only where a line actually
breaks.

HTML export always runs the same solver at the configured export measure, even
when an embedding application disables Knuth-Plass for live editing. Exported
lines are materialized as static DOM, so HTML readers and print/PDF engines do
not depend on editor state or browser hyphenation support.

## Repository layout

- `src/editor/` contains the editor runtime and host-neutral integrations.
- `src/styles/` contains the baseline tokens and editor stylesheets.
- `src/assets/lang-icons/` contains the bundled language icons.
- `tests/` contains the Core unit and source-contract tests.

The package exports the stable root API plus module-level editor entry points
under `@nota-md/core/editor/*` for host integration. The official Nota shell
uses those module entry points while its own application chrome stays outside
this repository.

## Development

```sh
npm install
npm run build
npm test
npm run pack:check
```

`npm run build` creates per-module ESM under `dist/editor/`, declaration files
under `dist/types/`, and the generated stylesheets `dist/base.css`,
`dist/editor.css` and `dist/nota-core.css`.
