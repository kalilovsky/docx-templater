import React from "react";
/**
 * =============================================================================
 * FIELD CONFIG DIALOG
 * =============================================================================
 * Modal dialog for configuring a template field.
 * Used for both creating new fields and editing existing ones.
 *
 * FORM FIELDS:
 * - Label (required): Human-readable name
 * - Key (required): Placeholder identifier (auto-generated from label)
 * - Type (required): text | date | number
 * - Required (optional): Checkbox for mandatory field
 * =============================================================================
 */

import { useState, useEffect } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Checkbox } from "primereact/checkbox";
import { Button } from "primereact/button";
import type { TemplateField, FieldType } from "../../types";

export interface FieldConfigDialogProps {
  /**
   * Controls dialog visibility.
   */
  visible: boolean;

  /**
   * Callback to close the dialog.
   */
  onHide: () => void;

  /**
   * Existing field data for editing mode.
   * If null, dialog is in "create" mode.
   */
  field: TemplateField | null;

  /**
   * Callback fired when field is saved.
   * @param field - The configured field (new or updated)
   */
  onSave: (field: TemplateField) => void;

  /**
   * Existing field keys to prevent duplicates.
   * Used for validation in create mode.
   */
  existingKeys: string[];

  /**
   * Optional callback to clear formatting before inserting a new field.
   * Called only in create mode, before onSave.
   */
  onBeforeInsert?: () => void;
}

interface FieldTypeOption {
  label: string;
  value: FieldType;
  icon: string;
}

const FIELD_TYPE_OPTIONS: FieldTypeOption[] = [
  { label: "Texte", value: "text", icon: "pi pi-align-left" },
  { label: "Date", value: "date", icon: "pi pi-calendar" },
  { label: "Nombre", value: "number", icon: "pi pi-hashtag" },
];

/**
 * Generates a key from a label.
 * Transforms "Nom du salarié" → "nom_du_salarie"
 *
 * @param label - The human-readable label
 * @returns A valid key string
 */
export function generateKeyFromLabel(label: string): string {
  return label
    .toLowerCase()
    // Normalize to decompose accents
    .normalize("NFD")
    // Remove accent marks
    .replace(/[\u0300-\u036f]/g, "")
    // Replace spaces and special chars with underscore
    .replace(/[^a-z0-9]/g, "_")
    // Remove consecutive underscores
    .replace(/_+/g, "_")
    // Trim underscores from start/end
    .replace(/^_|_$/g, "");
}

/**
 * Validates a field key.
 * @param key - Key to validate
 * @param existingKeys - Array of keys already in use
 * @param currentKey - Current key if editing (to allow same key)
 * @returns Error message or null if valid
 */
export function validateKey(
  key: string,
  existingKeys: string[],
  currentKey?: string
): string | null {
  if (!key || key.trim() === "") {
    return "La clé est requise";
  }

  if (!/^[a-z]/.test(key)) {
    return "La clé doit commencer par une lettre";
  }

  if (!/^[a-z][a-z0-9_]*$/.test(key)) {
    return "La clé ne peut contenir que des lettres minuscules, chiffres et underscores";
  }

  if (existingKeys.includes(key) && key !== currentKey) {
    return "Cette clé existe déjà";
  }

  return null;
}

export function FieldConfigDialog({
  visible,
  onHide,
  field,
  onSave,
  existingKeys,
  onBeforeInsert,
}: FieldConfigDialogProps): React.ReactElement {
  const isEditMode = field !== null;

  // Form state
  const [label, setLabel] = useState("");
  const [key, setKey] = useState("");
  const [type, setType] = useState<FieldType>("text");
  const [required, setRequired] = useState(false);

  // Validation state
  const [labelError, setLabelError] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);

  // Track if key was manually edited
  const [keyManuallyEdited, setKeyManuallyEdited] = useState(false);

  // Initialize form when dialog opens or field changes
  useEffect(() => {
    if (visible) {
      if (field) {
        // Edit mode: populate from field
        setLabel(field.label);
        setKey(field.key);
        setType(field.type);
        setRequired(field.required);
        setKeyManuallyEdited(true); // Don't auto-generate in edit mode
      } else {
        // Create mode: reset form
        setLabel("");
        setKey("");
        setType("text");
        setRequired(false);
        setKeyManuallyEdited(false);
      }
      setLabelError(null);
      setKeyError(null);
    }
  }, [visible, field]);

  // Auto-generate key from label in create mode
  useEffect(() => {
    if (!isEditMode && !keyManuallyEdited && label) {
      const generatedKey = generateKeyFromLabel(label);
      setKey(generatedKey);
      setKeyError(null);
    }
  }, [label, isEditMode, keyManuallyEdited]);

  const handleLabelChange = (value: string) => {
    setLabel(value);
    if (value.trim()) {
      setLabelError(null);
    }
  };

  const handleKeyChange = (value: string) => {
    setKey(value);
    setKeyManuallyEdited(true);
    setKeyError(null);
  };

  const validate = (): boolean => {
    let isValid = true;

    // Validate label
    if (!label.trim()) {
      setLabelError("Le libellé est requis");
      isValid = false;
    } else {
      setLabelError(null);
    }

    // Validate key
    const keyValidationError = validateKey(
      key,
      existingKeys,
      field?.key
    );
    if (keyValidationError) {
      setKeyError(keyValidationError);
      isValid = false;
    } else {
      setKeyError(null);
    }

    return isValid;
  };

  const handleSave = () => {
    if (!validate()) {
      return;
    }

    // Clear formatting before inserting new field (not in edit mode)
    if (!isEditMode && onBeforeInsert) {
      onBeforeInsert();
    }

    const newField: TemplateField = {
      key: key.trim(),
      label: label.trim(),
      type,
      required,
    };

    onSave(newField);
    onHide();
  };

  const fieldTypeTemplate = (option: FieldTypeOption) => (
    <div className="flex align-items-center gap-2">
      <i className={option.icon} />
      <span>{option.label}</span>
    </div>
  );

  const footer = (
    <div className="flex justify-content-end gap-2">
      <Button
        label="Annuler"
        icon="pi pi-times"
        severity="secondary"
        outlined
        onClick={onHide}
      />
      <Button
        label={isEditMode ? "Mettre à jour" : "Ajouter"}
        icon="pi pi-check"
        onClick={handleSave}
      />
    </div>
  );

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      header={isEditMode ? "Modifier le champ" : "Nouveau champ"}
      footer={footer}
      style={{ width: "450px" }}
      modal
      closable
      draggable={false}
    >
      <div className="flex flex-column gap-4 pt-2">
        {/* Label field */}
        <div className="flex flex-column gap-2">
          <label htmlFor="field-label" className="font-semibold">
            Libellé <span className="text-red-500">*</span>
          </label>
          <InputText
            id="field-label"
            value={label}
            onChange={(e) => handleLabelChange(e.target.value)}
            placeholder="Ex: Nom du salarié"
            className={labelError ? "p-invalid" : ""}
            autoFocus
          />
          {labelError && <small className="p-error">{labelError}</small>}
        </div>

        {/* Key field */}
        <div className="flex flex-column gap-2">
          <label htmlFor="field-key" className="font-semibold">
            Clé <span className="text-red-500">*</span>
          </label>
          <InputText
            id="field-key"
            value={key}
            onChange={(e) => handleKeyChange(e.target.value.toLowerCase())}
            placeholder="Ex: nom_salarie"
            className={keyError ? "p-invalid" : ""}
          />
          <small className={keyError ? "p-error" : "text-500"}>
            {keyError ||
              "Identifiant unique utilisé dans le document ({{clé}})"}
          </small>
        </div>

        {/* Type field */}
        <div className="flex flex-column gap-2">
          <label htmlFor="field-type" className="font-semibold">
            Type <span className="text-red-500">*</span>
          </label>
          <Dropdown
            id="field-type"
            value={type}
            onChange={(e) => setType(e.value)}
            options={FIELD_TYPE_OPTIONS}
            optionLabel="label"
            optionValue="value"
            itemTemplate={fieldTypeTemplate}
            valueTemplate={fieldTypeTemplate}
            className="w-full"
          />
        </div>

        {/* Required checkbox */}
        <div className="flex align-items-center gap-2">
          <Checkbox
            inputId="field-required"
            checked={required}
            onChange={(e) => setRequired(e.checked ?? false)}
          />
          <label htmlFor="field-required" className="cursor-pointer">
            Champ obligatoire
          </label>
        </div>
      </div>
    </Dialog>
  );
}
