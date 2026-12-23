/**
 * Compatibility exports for callers that still import the former
 * code-block-only navigation module. New code uses `block-surface`.
 */

export {
  blockSurfaceExitTransaction as codeBlockExitTransaction,
  blockSurfaceSourceEdge as codeBlockSourceEdge,
  bootstrapBlockSurfaceExit as bootstrapCodeBlockExit,
  clampBlockSurfaceOffset as clampCodeBlockSelectionOffset,
  createBlockSurfaceExitNavigator as createCodeBlockExitNavigator,
  createBareFenceBlock,
  keyboardEntryPosition,
  moveBootstrapBlockCaret as moveBootstrapCodeBlockCaret,
  type BlockSurfaceExitSide as CodeBlockExitSide,
} from "./block-surface";
