import React from "react";
/**
 * =============================================================================
 * FIELD LIST PANEL
 * =============================================================================
 * Sidebar panel displaying all fields configured in the current template.
 * Provides actions to edit and delete fields.
 *
 * FEATURES:
 * - List all fields with icon indicating type
 * - Show required indicator
 * - Edit button → opens FieldConfigDialog
 * - Delete button → removes field (with confirmation)
 * - Empty state when no fields
 * =============================================================================
 */

import { Button } from "primereact/button";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { Tag } from "primereact/tag";
import type { TemplateField, FieldType } from "../../types";

export interface FieldListPanelProps {
  /**
   * Array of fields to display.
   */
  fields: TemplateField[];

  /**
   * Callback when user wants to edit a field.
   * @param field - The field to edit
   */
  onEditField: (field: TemplateField) => void;

  /**
   * Callback when user wants to delete a field.
   * @param fieldKey - The key of the field to delete
   */
  onDeleteField: (fieldKey: string) => void;

  /**
   * Optional: Currently selected field key (for highlighting)
   */
  selectedFieldKey?: string;

  /**
   * Optional: Callback when a field is selected (clicked)
   */
  onSelectField?: (field: TemplateField) => void;

  /**
   * Optional: Callback when user wants to add a new field
   */
  onAddField?: () => void;
}

/**
 * Returns the appropriate icon class for a field type.
 * @param type - The field type
 * @returns PrimeIcons class name
 */
export function getFieldTypeIcon(type: FieldType): string {
  switch (type) {
    case "text":
      return "pi pi-align-left";
    case "date":
      return "pi pi-calendar";
    case "number":
      return "pi pi-hashtag";
    default:
      return "pi pi-question";
  }
}

/**
 * Returns a human-readable label for a field type.
 * @param type - The field type
 * @returns Display label in French
 */
export function getFieldTypeLabel(type: FieldType): string {
  switch (type) {
    case "text":
      return "Texte";
    case "date":
      return "Date";
    case "number":
      return "Nombre";
    default:
      return "Inconnu";
  }
}

/**
 * Returns the severity for a field type badge.
 */
function getFieldTypeSeverity(
  type: FieldType
): "success" | "info" | "warning" | "danger" | "secondary" | null {
  switch (type) {
    case "text":
      return "info";
    case "date":
      return "success";
    case "number":
      return "warning";
    default:
      return "secondary";
  }
}

export function FieldListPanel({
  fields,
  onEditField,
  onDeleteField,
  selectedFieldKey,
  onSelectField,
  onAddField,
}: FieldListPanelProps): React.ReactElement {
  const confirmDelete = (field: TemplateField) => {
    confirmDialog({
      message: `Êtes-vous sûr de vouloir supprimer le champ "${field.label}" ?`,
      header: "Confirmation de suppression",
      icon: "pi pi-exclamation-triangle",
      acceptClassName: "p-button-danger",
      acceptLabel: "Supprimer",
      rejectLabel: "Annuler",
      accept: () => onDeleteField(field.key),
    });
  };

  return (
    <div className="flex flex-column h-full">
      <ConfirmDialog />

      {/* Header */}
      <div className="flex align-items-center justify-content-between p-3 border-bottom-1 surface-border">
        <h3 className="m-0 text-lg font-semibold">
          Champs ({fields.length})
        </h3>
        {onAddField && (
          <Button
            icon="pi pi-plus"
            rounded
            text
            size="small"
            tooltip="Ajouter un champ"
            tooltipOptions={{ position: "left" }}
            onClick={onAddField}
          />
        )}
      </div>

      {/* Field list */}
      <div className="flex-1 overflow-auto p-2">
        {fields.length === 0 ? (
          <div className="flex flex-column align-items-center justify-content-center h-full text-center text-500 p-4">
            <i className="pi pi-inbox text-4xl mb-3" />
            <p className="m-0 mb-2">Aucun champ configuré</p>
            <small>
              Tapez <code className="text-primary">{"{{"}</code> dans le
              document pour ajouter un champ
            </small>
          </div>
        ) : (
          <div className="flex flex-column gap-2">
            {fields.map((field) => (
              <div
                key={field.key}
                className={`flex align-items-center p-3 border-round cursor-pointer transition-colors transition-duration-150 ${
                  selectedFieldKey === field.key
                    ? "bg-primary-100 border-1 border-primary"
                    : "surface-100 hover:surface-200"
                }`}
                onClick={() => onSelectField?.(field)}
              >
                {/* Field icon */}
                <i
                  className={`${getFieldTypeIcon(field.type)} text-xl mr-3 text-600`}
                />

                {/* Field info */}
                <div className="flex-1 min-w-0">
                  <div className="flex align-items-center gap-2 mb-1">
                    <span className="font-semibold text-overflow-ellipsis overflow-hidden white-space-nowrap">
                      {field.label}
                    </span>
                    {field.required && (
                      <span className="text-red-500 font-bold">*</span>
                    )}
                  </div>
                  <div className="flex align-items-center gap-2">
                    <code className="text-xs text-500 bg-surface-200 px-1 border-round">
                      {`{${field.key}}`}
                    </code>
                    <Tag
                      value={getFieldTypeLabel(field.type)}
                      severity={getFieldTypeSeverity(field.type)}
                      className="text-xs"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1 ml-2">
                  <Button
                    icon="pi pi-pencil"
                    rounded
                    text
                    size="small"
                    severity="secondary"
                    tooltip="Modifier"
                    tooltipOptions={{ position: "top" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditField(field);
                    }}
                  />
                  <Button
                    icon="pi pi-trash"
                    rounded
                    text
                    size="small"
                    severity="danger"
                    tooltip="Supprimer"
                    tooltipOptions={{ position: "top" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      confirmDelete(field);
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
