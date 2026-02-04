/**
 * =============================================================================
 * VARIABLE PLACEHOLDER VIEW
 * =============================================================================
 * NodeView class for rendering VariablePlaceholder in SuperDoc's presentation layer.
 * =============================================================================
 */

import type { VariablePlaceholderAttrs } from "./types";

// Default CSS class
const DEFAULT_CLASS = "variable-placeholder";

interface NodeViewProps {
  node: {
    type: { name: string };
    attrs: VariablePlaceholderAttrs;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  editor: any;
  getPos: () => number | undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  decorations: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  innerDecorations: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  extension: any;
  htmlAttributes: Record<string, unknown>;
}

/**
 * NodeView for VariablePlaceholder - renders in SuperDoc's visible presentation layer.
 */
export class VariablePlaceholderView {
  node: NodeViewProps["node"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  view: any;
  getPos: () => number | undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  decorations: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  innerDecorations: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  editor: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  extension: any;
  htmlAttributes: Record<string, unknown>;
  root: HTMLElement | null = null;

  constructor(props: NodeViewProps) {
    this.node = props.node;
    this.view = props.editor.view;
    this.getPos = props.getPos;
    this.decorations = props.decorations;
    this.innerDecorations = props.innerDecorations;
    this.editor = props.editor;
    this.extension = props.extension;
    this.htmlAttributes = props.htmlAttributes;

    this.mount();
  }

  /**
   * Called when the view is first created.
   */
  mount(): void {
    this.root = this.createElement();
  }

  /**
   * The root DOM element for this node view.
   */
  get dom(): HTMLElement | null {
    return this.root;
  }

  /**
   * For atomic nodes, contentDOM is null (no editable content inside).
   */
  get contentDOM(): null {
    return null;
  }

  /**
   * Create the DOM element for this node.
   */
  createElement(): HTMLElement {
    const attrs = this.node.attrs;
    const element = document.createElement("span");

    // Set CSS class
    element.className = DEFAULT_CLASS;

    // Set data attributes
    element.setAttribute("data-node-type", "variablePlaceholder");
    element.setAttribute("data-variable-placeholder", "true");
    element.setAttribute("data-key", attrs.key || "");
    element.setAttribute("data-label", attrs.label || "");
    element.setAttribute("data-type", attrs.type || "text");
    element.setAttribute("data-required", String(attrs.required || false));

    // Set other attributes
    element.setAttribute("contenteditable", "false");
    element.setAttribute("draggable", "true");
    element.setAttribute(
      "title",
      `${attrs.label} (${attrs.type}${attrs.required ? ", requis" : ""})`
    );

    // Set text content
    element.textContent = `{{${attrs.key}}}`;

    // Apply any additional HTML attributes passed from the extension
    if (this.htmlAttributes) {
      Object.entries(this.htmlAttributes).forEach(([key, value]) => {
        if (value !== undefined && value !== null && key !== "class") {
          element.setAttribute(key, String(value));
        }
      });
    }

    return element;
  }

  /**
   * Update the view when the node changes.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update(node: NodeViewProps["node"], decorations: any, innerDecorations: any): boolean {
    // Only update if it's the same node type
    if (node.type.name !== this.node.type.name) {
      return false;
    }

    this.node = node;
    this.decorations = decorations;
    this.innerDecorations = innerDecorations;

    // Update the DOM element
    if (this.root) {
      const attrs = this.node.attrs;
      this.root.setAttribute("data-key", attrs.key || "");
      this.root.setAttribute("data-label", attrs.label || "");
      this.root.setAttribute("data-type", attrs.type || "text");
      this.root.setAttribute("data-required", String(attrs.required || false));
      this.root.setAttribute(
        "title",
        `${attrs.label} (${attrs.type}${attrs.required ? ", requis" : ""})`
      );
      this.root.textContent = `{{${attrs.key}}}`;
    }

    return true;
  }

  /**
   * Handle events - for atomic nodes, let ProseMirror handle most events.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  stopEvent(_event: Event): boolean {
    return false;
  }

  /**
   * Ignore mutations for atomic nodes.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  ignoreMutation(_mutation: any): boolean {
    return true;
  }

  /**
   * Clean up when the view is destroyed.
   */
  destroy(): void {
    this.root?.remove();
  }
}

export default VariablePlaceholderView;
