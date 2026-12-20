/**
 * Mermaid 11.12.0 error diagram compatibility renderer.
 *
 * Mermaid 13 removed the classic bomb error diagram and now emits a plain text
 * SVG. This module preserves the upstream Mermaid 11 artwork and geometry in
 * Nota without modifying or downgrading the installed Mermaid package.
 *
 * Source: mermaid@11.12.0
 * packages/mermaid/src/diagrams/error/errorRenderer.ts
 * License: MIT (see THIRD-PARTY.md)
 */

import mermaidPackage from "mermaid/package.json";

const svgNamespace = "http://www.w3.org/2000/svg";

const bombPaths = [
  "m411.313,123.313c6.25-6.25 6.25-16.375 0-22.625s-16.375-6.25-22.625,0l-32,32-9.375,9.375-20.688-20.688c-12.484-12.5-32.766-12.5-45.25,0l-16,16c-1.261,1.261-2.304,2.648-3.31,4.051-21.739-8.561-45.324-13.426-70.065-13.426-105.867,0-192,86.133-192,192s86.133,192 192,192 192-86.133 192-192c0-24.741-4.864-48.327-13.426-70.065 1.402-1.007 2.79-2.049 4.051-3.31l16-16c12.5-12.492 12.5-32.758 0-45.25l-20.688-20.688 9.375-9.375 32.001-31.999zm-219.313,100.687c-52.938,0-96,43.063-96,96 0,8.836-7.164,16-16,16s-16-7.164-16-16c0-70.578 57.422-128 128-128 8.836,0 16,7.164 16,16s-7.164,16-16,16z",
  "m459.02,148.98c-6.25-6.25-16.375-6.25-22.625,0s-6.25,16.375 0,22.625l16,16c3.125,3.125 7.219,4.688 11.313,4.688 4.094,0 8.188-1.563 11.313-4.688 6.25-6.25 6.25-16.375 0-22.625l-16.001-16z",
  "m340.395,75.605c3.125,3.125 7.219,4.688 11.313,4.688 4.094,0 8.188-1.563 11.313-4.688 6.25-6.25 6.25-16.375 0-22.625l-16-16c-6.25-6.25-16.375-6.25-22.625,0s-6.25,16.375 0,22.625l15.999,16z",
  "m400,64c8.844,0 16-7.164 16-16v-32c0-8.836-7.156-16-16-16-8.844,0-16,7.164-16,16v32c0,8.836 7.156,16 16,16z",
  "m496,96.586h-32c-8.844,0-16,7.164-16,16 0,8.836 7.156,16 16,16h32c8.844,0 16-7.164 16-16 0-8.836-7.156-16-16-16z",
  "m436.98,75.605c3.125,3.125 7.219,4.688 11.313,4.688 4.094,0 8.188-1.563 11.313-4.688l32-32c6.25-6.25 6.25-16.375 0-22.625s-16.375-6.25-22.625,0l-32,32c-6.251,6.25-6.251,16.375-0.001,22.625z",
];

export interface MermaidErrorDiagramText {
  x: number;
  y: number;
  fontSize: string;
  text: string;
}

export interface MermaidErrorDiagramSpec {
  viewBoxWidth: number;
  viewBoxHeight: number;
  maxWidth: number;
  paths: readonly string[];
  texts: readonly MermaidErrorDiagramText[];
}

export function mermaidErrorDiagramSpec(
  version: string = mermaidPackage.version,
): MermaidErrorDiagramSpec {
  return {
    viewBoxWidth: 2412,
    viewBoxHeight: 512,
    maxWidth: 512,
    paths: bombPaths,
    texts: [
      {
        x: 1440,
        y: 250,
        fontSize: "150px",
        text: "Syntax error in text",
      },
      {
        x: 1250,
        y: 400,
        fontSize: "100px",
        text: `mermaid version ${version}`,
      },
    ],
  };
}

export function mermaidErrorDiagramSvg(message: string, id: string): string {
  const spec = mermaidErrorDiagramSpec();
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("xmlns", svgNamespace);
  svg.setAttribute("id", id);
  svg.setAttribute("class", "mermaid mermaid-error");
  svg.setAttribute("width", "100%");
  svg.setAttribute("viewBox", `0 0 ${spec.viewBoxWidth} ${spec.viewBoxHeight}`);
  svg.setAttribute("style", `max-width: ${spec.maxWidth}px;`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-roledescription", "error");
  svg.setAttribute("aria-label", message);

  const title = document.createElementNS(svgNamespace, "title");
  title.textContent = "Syntax error in text";
  svg.append(title);

  const group = document.createElementNS(svgNamespace, "g");
  for (const pathData of spec.paths) {
    const path = document.createElementNS(svgNamespace, "path");
    path.setAttribute("class", "error-icon");
    path.setAttribute("d", pathData);
    group.append(path);
  }
  for (const textSpec of spec.texts) {
    const text = document.createElementNS(svgNamespace, "text");
    text.setAttribute("class", "error-text");
    text.setAttribute("x", String(textSpec.x));
    text.setAttribute("y", String(textSpec.y));
    text.setAttribute("font-size", textSpec.fontSize);
    text.setAttribute("style", "text-anchor: middle;");
    text.textContent = textSpec.text;
    group.append(text);
  }
  svg.append(group);
  return svg.outerHTML;
}
