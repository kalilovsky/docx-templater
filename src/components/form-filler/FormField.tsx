import React from "react";
/**
 * =============================================================================
 * FORM FIELD
 * =============================================================================
 * Renders a single form field based on its type.
 * Handles all input types: text, date, number.
 *
 * RESPONSIBILITIES:
 * - Render appropriate PrimeReact input component
 * - Display label with required indicator
 * - Show validation error if any
 * - Call onChange with properly typed value
 * =============================================================================
 */

import { InputText } from "primereact/inputtext";
import { InputNumber } from "primereact/inputnumber";
import { Calendar } from "primereact/calendar";
import type { TemplateField } from "../../types";

export interface FormFieldProps {
  /**
   * Field configuration.
   */
  field: TemplateField;

  /**
   * Current value. Type depends on field.type:
   * - text: string
   * - date: Date | null
   * - number: number | null
   */
  value: string | number | Date | null;

  /**
   * Callback when value changes.
   * @param key - The field key
   * @param value - The new value
   */
  onChange: (key: string, value: string | number | Date | null) => void;

  /**
   * Validation error message to display.
   * If set, field shows error state.
   */
  error?: string;

  /**
   * Whether the field is disabled.
   */
  disabled?: boolean;
}

export function FormField({
  field,
  value,
  onChange,
  error,
  disabled = false,
}: FormFieldProps): React.ReactElement {
  const renderInput = () => {
    switch (field.type) {
      case "text":
        return (
          <InputText
            id={field.key}
            value={(value as string) || ""}
            onChange={(e) => onChange(field.key, e.target.value)}
            className={`w-full ${error ? "p-invalid" : ""}`}
            disabled={disabled}
            placeholder={`Saisir ${field.label.toLowerCase()}...`}
          />
        );

      case "date":
        return (
          <Calendar
            id={field.key}
            value={value instanceof Date ? value : null}
            onChange={(e) => onChange(field.key, e.value as Date | null)}
            className={`w-full ${error ? "p-invalid" : ""}`}
            disabled={disabled}
            dateFormat="dd/mm/yy"
            showIcon
            placeholder="JJ/MM/AAAA"
            locale="fr"
          />
        );

      case "number":
        return (
          <InputNumber
            id={field.key}
            value={typeof value === "number" ? value : null}
            onValueChange={(e) => onChange(field.key, e.value ?? null)}
            className={`w-full ${error ? "p-invalid" : ""}`}
            disabled={disabled}
            placeholder="0"
            locale="fr-FR"
            minFractionDigits={0}
            maxFractionDigits={2}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="field mb-4">
      <label htmlFor={field.key} className="block font-medium mb-2">
        {field.label}
        {field.required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {renderInput()}
      {error && <small className="p-error block mt-1">{error}</small>}
    </div>
  );
}
