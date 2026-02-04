import React from "react";
/**
 * =============================================================================
 * SAVE SCHEMA DIALOG
 * =============================================================================
 * Dialog for naming and saving a template schema.
 * Allows creating new schema or updating existing one.
 * =============================================================================
 */

import { useState, useEffect } from "react";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Button } from "primereact/button";

export interface SaveSchemaDialogProps {
  /**
   * Controls dialog visibility.
   */
  visible: boolean;

  /**
   * Callback to close the dialog.
   */
  onHide: () => void;

  /**
   * Existing schema name (for edit mode).
   * If provided, dialog is in "update" mode.
   */
  existingName?: string;

  /**
   * Existing schema ID (for update mode).
   */
  existingId?: string;

  /**
   * Callback fired when user confirms save.
   * @param name - The template name
   * @param isUpdate - true if updating existing, false if creating new
   */
  onSave: (name: string, isUpdate: boolean) => void;

  /**
   * Existing schema names for duplicate validation.
   */
  existingNames: string[];
}

export function SaveSchemaDialog({
  visible,
  onHide,
  existingName,
  existingId,
  onSave,
  existingNames,
}: SaveSchemaDialogProps): React.ReactElement {
  const isUpdateMode = !!existingId;
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Initialize form when dialog opens
  useEffect(() => {
    if (visible) {
      setName(existingName || "");
      setError(null);
    }
  }, [visible, existingName]);

  const validate = (): boolean => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Le nom du template est requis");
      return false;
    }

    // Check for duplicates (allow same name if updating)
    const isDuplicate = existingNames.some(
      (n) => n.toLowerCase() === trimmedName.toLowerCase() && n !== existingName
    );
    if (isDuplicate) {
      setError("Un template avec ce nom existe déjà");
      return false;
    }

    setError(null);
    return true;
  };

  const handleSave = () => {
    if (!validate()) {
      return;
    }

    onSave(name.trim(), isUpdateMode);
    onHide();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    }
  };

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
        label={isUpdateMode ? "Mettre à jour" : "Créer"}
        icon="pi pi-save"
        onClick={handleSave}
      />
    </div>
  );

  return (
    <Dialog
      visible={visible}
      onHide={onHide}
      header={isUpdateMode ? "Mettre à jour le schéma" : "Sauvegarder le schéma"}
      footer={footer}
      style={{ width: "400px" }}
      modal
      closable
      draggable={false}
    >
      <div className="flex flex-column gap-2 pt-2">
        <label htmlFor="schema-name" className="font-semibold">
          Nom du template <span className="text-red-500">*</span>
        </label>
        <InputText
          id="schema-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Ex: Contrat CDI"
          className={error ? "p-invalid" : ""}
          autoFocus
        />
        {error && <small className="p-error">{error}</small>}
      </div>
    </Dialog>
  );
}
