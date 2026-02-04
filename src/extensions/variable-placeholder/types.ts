/**
 * =============================================================================
 * VARIABLE PLACEHOLDER TYPES
 * =============================================================================
 * Type definitions for the VariablePlaceholder custom node extension.
 * =============================================================================
 */

import type { FieldType } from "../../types";

/**
 * Attributes stored on each VariablePlaceholder node in ProseMirror.
 */
export interface VariablePlaceholderAttrs {
  /**
   * Unique key used as placeholder identifier (e.g., "nom_salarie").
   * This becomes {{key}} in the exported document.
   */
  key: string;

  /**
   * Human-readable label for display (e.g., "Nom du salarié").
   */
  label: string;

  /**
   * Data type of the field.
   */
  type: FieldType;

  /**
   * Whether the field is required.
   */
  required: boolean;
}

/**
 * Options for the VariablePlaceholder extension.
 */
export interface VariablePlaceholderOptions {
  /**
   * CSS class applied to placeholder elements.
   * @default "variable-placeholder"
   */
  HTMLClass?: string;

  /**
   * Callback when a placeholder is inserted.
   */
  onInsert?: (attrs: VariablePlaceholderAttrs) => void;

  /**
   * Callback when a placeholder is deleted.
   */
  onDelete?: (key: string) => void;

  /**
   * Callback when a placeholder is selected.
   */
  onSelect?: (attrs: VariablePlaceholderAttrs | null) => void;
}

/**
 * Storage for the VariablePlaceholder extension.
 */
export interface VariablePlaceholderStorage {
  /**
   * Track the currently selected placeholder key.
   */
  selectedKey: string | null;
}
