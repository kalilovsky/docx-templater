import React from "react";
/**
 * =============================================================================
 * DYNAMIC FORM
 * =============================================================================
 * Generates a complete form from a template schema.
 * Handles form state, validation, and submission.
 *
 * RESPONSIBILITIES:
 * - Render FormField for each field in schema
 * - Manage form data state
 * - Validate all fields on submit
 * - Provide form data to parent for document generation
 * =============================================================================
 */

import { useState, useEffect } from "react";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { FormField } from "./FormField";
import { isEmpty } from "../../utils";
import type {
  TemplateSchema,
  FormData,
  FormValidationResult,
  FieldValidationResult,
} from "../../types";

export interface DynamicFormProps {
  /**
   * The template schema defining the fields.
   */
  schema: TemplateSchema;

  /**
   * Callback fired when form is submitted with valid data.
   * @param data - The form data, ready for document generation
   */
  onSubmit: (data: FormData) => void;

  /**
   * Whether the form is in a loading/processing state.
   * Disables inputs and submit button.
   */
  isProcessing?: boolean;

  /**
   * Optional initial values for the form.
   */
  initialValues?: FormData;

  /**
   * Optional callback to go back to selection
   */
  onBack?: () => void;
}

/**
 * Validate form data against schema requirements.
 * @param schema - The template schema
 * @param data - The form data to validate
 * @returns Validation result with all errors
 */
export function validateFormData(
  schema: TemplateSchema,
  data: FormData
): FormValidationResult {
  const errors: FieldValidationResult[] = [];

  for (const field of schema.fields) {
    const value = data[field.key];
    let isValid = true;
    let errorMessage: string | undefined;

    // Check required
    if (field.required) {
      if (isEmpty(value)) {
        isValid = false;
        errorMessage = "Ce champ est obligatoire";
      }
    }

    // Type-specific validation
    if (isValid && value !== null && value !== undefined && value !== "") {
      switch (field.type) {
        case "number":
          if (typeof value === "string" && isNaN(Number(value))) {
            isValid = false;
            errorMessage = "Veuillez entrer un nombre valide";
          }
          break;

        case "date":
          if (value && !(value instanceof Date) && isNaN(Date.parse(String(value)))) {
            isValid = false;
            errorMessage = "Veuillez entrer une date valide";
          }
          break;
      }
    }

    if (!isValid) {
      errors.push({
        key: field.key,
        isValid: false,
        errorMessage,
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Get initial form data with default values.
 * @param schema - The template schema
 * @returns FormData with empty/default values for each field
 */
export function getInitialFormData(schema: TemplateSchema): FormData {
  const data: FormData = {};

  for (const field of schema.fields) {
    switch (field.type) {
      case "text":
        data[field.key] = "";
        break;
      case "number":
        data[field.key] = null;
        break;
      case "date":
        data[field.key] = null;
        break;
      default:
        data[field.key] = "";
    }
  }

  return data;
}

export function DynamicForm({
  schema,
  onSubmit,
  isProcessing = false,
  initialValues,
  onBack,
}: DynamicFormProps): React.ReactElement {
  const [formData, setFormData] = useState<FormData>(() =>
    initialValues || getInitialFormData(schema)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when schema changes
  useEffect(() => {
    setFormData(initialValues || getInitialFormData(schema));
    setErrors({});
  }, [schema, initialValues]);

  const handleFieldChange = (
    key: string,
    value: string | number | Date | null
  ) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));

    // Clear error for this field
    if (errors[key]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[key];
        return newErrors;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate
    const validationResult = validateFormData(schema, formData);

    if (!validationResult.isValid) {
      // Convert errors array to record
      const errorRecord: Record<string, string> = {};
      for (const error of validationResult.errors) {
        if (error.errorMessage) {
          errorRecord[error.key] = error.errorMessage;
        }
      }
      setErrors(errorRecord);
      return;
    }

    // Submit
    onSubmit(formData);
  };

  return (
    <Card className="shadow-2">
      <div className="flex align-items-center justify-content-between mb-4">
        <div>
          <h2 className="m-0 mb-1">{schema.name}</h2>
          <p className="m-0 text-500">
            Remplissez les champs ci-dessous pour générer le document
          </p>
        </div>
        {onBack && (
          <Button
            icon="pi pi-arrow-left"
            label="Retour"
            severity="secondary"
            outlined
            onClick={onBack}
          />
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid">
          {schema.fields.map((field) => (
            <div key={field.key} className="col-12 md:col-6">
              <FormField
                field={field}
                value={formData[field.key]}
                onChange={handleFieldChange}
                error={errors[field.key]}
                disabled={isProcessing}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-content-end gap-2 mt-4 pt-4 border-top-1 surface-border">
          <Button
            type="button"
            label="Réinitialiser"
            icon="pi pi-refresh"
            severity="secondary"
            outlined
            disabled={isProcessing}
            onClick={() => {
              setFormData(getInitialFormData(schema));
              setErrors({});
            }}
          />
          <Button
            type="submit"
            label="Générer le document"
            icon={isProcessing ? "pi pi-spin pi-spinner" : "pi pi-file-export"}
            disabled={isProcessing}
          />
        </div>
      </form>
    </Card>
  );
}
