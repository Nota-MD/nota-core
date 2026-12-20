declare const __NOTA_CORE_VERSION__: string;

export const NOTA_CORE_VERSION =
  typeof __NOTA_CORE_VERSION__ === "string"
    ? __NOTA_CORE_VERSION__
    : "development";

export { createEditor, createEditor as createNotaCore } from "./create";
export type {
  CommandPayload,
  CreateOptions,
  EditorCommand,
  EditorHandle,
  SelectionContent,
} from "./create-types";
export type {
  NotaCoreDebugDetail,
  NotaCoreDebugScope,
  NotaCoreHost,
} from "./core-host";
