/**
 * =============================================================================
 * VARIABLE PLACEHOLDER NODE EXTENSION
 * =============================================================================
 * Custom Node extension for SuperDoc that renders {{key}} placeholders.
 *
 * DESIGN:
 * - Renders as inline `<span class="variable-placeholder">{{key}}</span>`
 * - Stores metadata (label, type, required) in node attributes
 * - Exports as plain text `{{key}}` that docxtemplater can find/replace
 * - Avoids SDT (Structured Document Tags) that cause Word nesting issues
 * =============================================================================
 */

import { Extensions } from "@harbour-enterprises/superdoc";
import type {
  VariablePlaceholderAttrs,
  VariablePlaceholderOptions,
} from "./types";

const {  Extension } = Extensions;


// Global storage for callbacks (since configure is not available)
let globalCallbacks: VariablePlaceholderOptions = {};

/**
 * Set callbacks for the VariablePlaceholder extension.
 * Call this before initializing SuperDoc.
 */
export function setVariablePlaceholderCallbacks(callbacks: VariablePlaceholderOptions): void {
  globalCallbacks = {  ...callbacks };
}

const findParentNodeClosestToPos = ($pos: any, predicate: any) => {
    for (let i = $pos.depth; i > 0; i--) {
        const node = $pos.node(i);
        if (predicate(node)) {
            return {
                pos: i > 0 ? $pos.before(i) : 0,
                start: $pos.start(i),
                depth: i,
                node
            };
        }
    }
};
const findParentNode = (predicate: any) => {
    return ({ $from }: {$from: any}) => findParentNodeClosestToPos($from, predicate);
};

function generateRandomSigned32BitIntStrId() {
    const val = Math.floor(Math.random() * 2147483647);
    return val.toString();
}

/**
 * VariablePlaceholder Node Extension.
 *
 * Creates an inline, atomic node that displays as {{key}} in the editor
 * and exports as plain text for docxtemplater processing.
 */
export const VariablePlaceholderCommands = Extension.create({
  name: "variablePlaceholderCommands",

  /**
   * Add commands for manipulating placeholders.
   */
  addCommands() {
    return {
      /**
       * Insert a new variable placeholder at current cursor position.
       * Uses the SuperDoc command pattern: (args) => ({ commands }) => { ... }
       */
      insertVariablePlaceholder:
        (options: VariablePlaceholderAttrs) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({  editor, dispatch, state , tr }: { commands: any, editor: any, dispatch: any, state: any, tr:any }) => {
          const { schema } = editor;

          let { from, to } = state.selection;

          if (dispatch) {

            let content = schema.text(options.label);

            if (!content) {
              content = schema.text(' ');
            }

            const attrs = {
              id: generateRandomSigned32BitIntStrId(),
              ...options,
            };

            const node = schema.nodes.variablePlaceholder.create(attrs, content, null);

            const parent = findParentNode((node: any) => node.type.name === 'variablePlaceholder')(state.selection);
            if (parent) {
              const insertPos = parent.pos + parent.node.nodeSize;
              from = to = insertPos;
            }

            tr.replaceWith(from, to, node);
            globalCallbacks.onInsert?.(options);
          }

          return true;

        },

      /**
       * Delete a placeholder by its key.
       */
      deleteVariablePlaceholder:
        (key: string) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ tr, dispatch, state }: any) => {
          if (!dispatch) return false;

          let deleted = false;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          state.doc.descendants((node: any, pos: number) => {
            if (
              node.type.name === "variablePlaceholder" &&
              node.attrs.key === key
            ) {
              tr.delete(pos, pos + node.nodeSize);
              deleted = true;
              return false; // Stop iteration
            }
            return true;
          });

          if (deleted) {
            dispatch(tr);
            globalCallbacks.onDelete?.(key);
          }

          return deleted;
        },

      /**
       * Update a placeholder's attributes by its key.
       */
      updateVariablePlaceholder:
        (key: string, newAttrs: Partial<VariablePlaceholderAttrs>) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ tr, dispatch, state }: any) => {
          if (!dispatch) return false;

          let updated = false;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          state.doc.descendants((node: any, pos: number) => {
            if (
              node.type.name === "variablePlaceholder" &&
              node.attrs.key === key
            ) {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                ...newAttrs,
              });
              updated = true;
              return false;
            }
            return true;
          });

          if (updated) {
            dispatch(tr);
          }

          return updated;
        },

      /**
       * Select a placeholder by its key (focus the editor on it).
       */
      selectVariablePlaceholder:
        (key: string) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ tr, dispatch, state, commands }: any) => {
          if (!dispatch) return false;

          let found = false;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          state.doc.descendants((node: any, pos: number) => {
            if (
              node.type.name === "variablePlaceholder" &&
              node.attrs.key === key
            ) {
              // Create a node selection
              const selection = state.selection.constructor.near(
                state.doc.resolve(pos)
              );
              tr.setSelection(selection);
              found = true;

              // Call onSelect callback
              globalCallbacks.onSelect?.(node.attrs as VariablePlaceholderAttrs);

              return false;
            }
            return true;
          });

          if (found) {
            dispatch(tr);
            commands.focus();
          }

          return found;
        },
    };
  },
});

export default VariablePlaceholderCommands;
