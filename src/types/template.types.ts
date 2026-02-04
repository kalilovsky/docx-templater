/**
 * =============================================================================
 * TEMPLATE TYPES
 * =============================================================================
 * Core type definitions for the Document Templating POC.
 * These types are the contract between all components.
 * =============================================================================
 */

/**
 * Supported field types for template placeholders.
 * - "text": Free text input
 * - "date": Date picker (format: dd/MM/yyyy for display, ISO for storage)
 * - "number": Numeric input with optional decimals
 */
export type FieldType = "text" | "date" | "number";

/**
 * Represents a single dynamic field in a template.
 * This is the unit of configuration for each placeholder.
 */
export interface TemplateField {
  /**
   * Unique identifier for the field.
   * Used as placeholder key in DOCX (e.g., {{nom_salarie}})
   * Convention: snake_case, lowercase, no special chars except underscore
   * Auto-generated from label but editable by user
   */
  key: string;

  /**
   * Human-readable label displayed in forms and UI.
   * Example: "Nom du salarié"
   */
  label: string;

  /**
   * Data type of the field, determines:
   * - The form input component rendered
   * - The validation rules applied
   * - The formatting on export
   */
  type: FieldType;

  /**
   * If true, the field must have a value before export.
   * Validation will block export if empty.
   */
  required: boolean;
}

/**
 * Complete schema for a saved template.
 * Stored in localStorage (without the DOCX file itself).
 */
export interface TemplateSchema {
  /** UUID v4 - generated on creation */
  id: string;

  /** User-defined name for the template (e.g., "Contrat CDI") */
  name: string;

  /** Ordered list of fields defined in this template */
  fields: TemplateField[];

  /** ISO 8601 date string - set on creation */
  createdAt: string;

  /** ISO 8601 date string - updated on each save */
  updatedAt?: string;
}

/**
 * Form data collected from user input.
 * Keys match TemplateField.key, values are the user inputs.
 */
export type FormData = Record<string, string | number | Date | null>;

/**
 * Validation result for a single field.
 */
export interface FieldValidationResult {
  key: string;
  isValid: boolean;
  errorMessage?: string;
}

/**
 * Complete validation result for a form.
 */
export interface FormValidationResult {
  isValid: boolean;
  errors: FieldValidationResult[];
}
