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
  VariablePlaceholderStorage,
} from "./types";
import { VariablePlaceholderView } from "./VariablePlaceholderView";

const { Attribute, Node } = Extensions;

/**
 * Default options for the extension.
 */
const DEFAULT_OPTIONS: VariablePlaceholderOptions = {
  HTMLClass: "variable-placeholder",
};

/**
 * VariablePlaceholder Node Extension.
 *
 * Creates an inline, atomic node that displays as {{key}} in the editor
 * and exports as plain text for docxtemplater processing.
 */
export const VariablePlaceholderNode = Node.create({
  name: "variablePlaceholder",

  // Inline node that appears within text
  group: "inline",
  inline: true,

  // Atomic: treated as a single unit, not editable inside
  atom: true,

  // Selectable and draggable for easy manipulation
  selectable: true,
  draggable: true,

  /**
   * Extension options.
   */
  addOptions() {
    return {
      ...DEFAULT_OPTIONS,
      htmlAttributes: {
        contenteditable: "false",
        class: DEFAULT_OPTIONS.HTMLClass,
      },
    };
  },

  /**
   * Extension storage for runtime state.
   */
  addStorage() {
    return {
      selectedKey: null,
    } as VariablePlaceholderStorage;
  },

  /**
   * Define the node's attributes with defaults.
   */
  addAttributes() {
    return {
      key: {
        default: "",
        parseDOM: (elem: HTMLElement) => elem.getAttribute("data-key") || "",
        renderDOM: (attrs: VariablePlaceholderAttrs) => {
          if (!attrs.key) return {};
          return { "data-key": attrs.key };
        },
      },
      label: {
        default: "",
        parseDOM: (elem: HTMLElement) => elem.getAttribute("data-label") || "",
        renderDOM: (attrs: VariablePlaceholderAttrs) => {
          if (!attrs.label) return {};
          return { "data-label": attrs.label };
        },
      },
      type: {
        default: "text",
        parseDOM: (elem: HTMLElement) =>
          (elem.getAttribute("data-type") as VariablePlaceholderAttrs["type"]) || "text",
        renderDOM: (attrs: VariablePlaceholderAttrs) => {
          return { "data-type": attrs.type || "text" };
        },
      },
      required: {
        default: false,
        parseDOM: (elem: HTMLElement) => elem.getAttribute("data-required") === "true",
        renderDOM: (attrs: VariablePlaceholderAttrs) => {
          return { "data-required": String(attrs.required || false) };
        },
      },
    };
  },

  /**
   * Parse from HTML - used when loading documents or pasting.
   */
  parseDOM() {
    return [
      {
        tag: `span[data-node-type="${this.name}"]`,
      },
      {
        tag: 'span[data-variable-placeholder="true"]',
      },
    ];
  },

  /**
   * Render to HTML - used for editor display.
   * Renders as: <span class="variable-placeholder" data-...>{{key}}</span>
   */
  renderDOM({ node, HTMLAttributes }: { node: { attrs: VariablePlaceholderAttrs }; HTMLAttributes: Record<string, unknown> }) {
    const attrs = node.attrs;
    const cssClass = DEFAULT_OPTIONS.HTMLClass || "variable-placeholder";

    const mergedAttrs = Attribute.mergeAttributes(
      this.options.htmlAttributes,
      HTMLAttributes,
      {
        class: cssClass,
        "data-node-type": this.name,
        "data-variable-placeholder": "true",
        title: `${attrs.label} (${attrs.type}${attrs.required ? ", requis" : ""})`,
      }
    );

    // Return span with text content showing {{key}}
    return ["span", mergedAttrs, `{{${attrs.key}}}`];
  },

  /**
   * Add node view for rendering in the editor's presentation layer.
   * Uses the VariablePlaceholderView class following SuperDoc's NodeView pattern.
   */
  addNodeView() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (props: any) => {
      return new VariablePlaceholderView(props);
    };
  },
});

export default VariablePlaceholderNode;
