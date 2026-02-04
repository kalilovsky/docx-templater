import React from "react";
/**
 * =============================================================================
 * TEMPLATE SELECTOR
 * =============================================================================
 * Two-step selection for the form filler:
 * 1. Upload the DOCX template (with placeholders)
 * 2. Select the corresponding schema from localStorage
 *
 * NOTE: In this POC, the user must manually match DOCX + schema.
 * In production, this would be automated via backend association.
 * =============================================================================
 */

import { useState } from "react";
import { Dropdown } from "primereact/dropdown";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";
import { DocumentUploader } from "../template-editor/DocumentUploader";
import { getFieldTypeLabel } from "../template-editor/FieldListPanel";
import type { TemplateSchema } from "../../types";

export interface TemplateSelectorProps {
  /**
   * Available schemas from localStorage.
   */
  schemas: TemplateSchema[];

  /**
   * Callback when both file and schema are selected.
   * @param file - The uploaded DOCX file
   * @param arrayBuffer - File content as ArrayBuffer
   * @param schema - The selected schema
   */
  onSelect: (
    file: File,
    arrayBuffer: ArrayBuffer,
    schema: TemplateSchema
  ) => void;

  /**
   * Callback when an error occurs.
   */
  onError?: (error: string) => void;
}

export function TemplateSelector({
  schemas,
  onSelect,
  onError,
}: TemplateSelectorProps): React.ReactElement {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileArrayBuffer, setFileArrayBuffer] = useState<ArrayBuffer | null>(null);
  const [selectedSchema, setSelectedSchema] = useState<TemplateSchema | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileUpload = (file: File, arrayBuffer: ArrayBuffer) => {
    setSelectedFile(file);
    setFileArrayBuffer(arrayBuffer);
    setUploadError(null);
  };

  const handleUploadError = (error: string) => {
    setUploadError(error);
    onError?.(error);
  };

  const handleContinue = () => {
    if (selectedFile && fileArrayBuffer && selectedSchema) {
      onSelect(selectedFile, fileArrayBuffer, selectedSchema);
    }
  };

  const canContinue = selectedFile && selectedSchema;

  // Schema dropdown template
  const schemaOptionTemplate = (option: TemplateSchema) => {
    if (!option) return null;

    return (
      <div className="flex align-items-center justify-content-between w-full">
        <span>{option.name}</span>
        <Tag
          value={`${option.fields.length} champ${option.fields.length > 1 ? "s" : ""}`}
          severity="info"
          className="ml-2"
        />
      </div>
    );
  };

  const selectedSchemaTemplate = (option: TemplateSchema | null) => {
    if (!option) {
      return <span className="text-500">Sélectionner un schéma...</span>;
    }
    return schemaOptionTemplate(option);
  };

  return (
    <div className="flex flex-column gap-4 p-4 max-w-30rem mx-auto">
      {/* Step 1: Upload DOCX */}
      <Card className="shadow-2">
        <div className="flex align-items-center gap-2 mb-3">
          <span className="flex align-items-center justify-content-center w-2rem h-2rem border-circle bg-primary text-white font-bold">
            1
          </span>
          <h3 className="m-0">Importer le template DOCX</h3>
        </div>

        <DocumentUploader
          onFileUpload={handleFileUpload}
          onError={handleUploadError}
          hasFile={!!selectedFile}
        />

        {selectedFile && (
          <div className="flex align-items-center gap-2 mt-3 p-2 surface-100 border-round">
            <i className="pi pi-file-word text-primary text-xl" />
            <span className="flex-1 text-overflow-ellipsis overflow-hidden">
              {selectedFile.name}
            </span>
            <Button
              icon="pi pi-times"
              rounded
              text
              size="small"
              severity="secondary"
              onClick={() => {
                setSelectedFile(null);
                setFileArrayBuffer(null);
              }}
            />
          </div>
        )}

        {uploadError && (
          <small className="p-error block mt-2">{uploadError}</small>
        )}
      </Card>

      {/* Step 2: Select Schema */}
      <Card className="shadow-2">
        <div className="flex align-items-center gap-2 mb-3">
          <span
            className={`flex align-items-center justify-content-center w-2rem h-2rem border-circle font-bold ${
              selectedFile
                ? "bg-primary text-white"
                : "bg-surface-200 text-500"
            }`}
          >
            2
          </span>
          <h3 className="m-0">Sélectionner le schéma</h3>
        </div>

        {schemas.length === 0 ? (
          <div className="text-center text-500 p-4">
            <i className="pi pi-inbox text-3xl mb-2" />
            <p className="m-0">
              Aucun schéma disponible. Créez d'abord un template dans l'éditeur.
            </p>
          </div>
        ) : (
          <>
            <Dropdown
              value={selectedSchema}
              onChange={(e) => setSelectedSchema(e.value)}
              options={schemas}
              optionLabel="name"
              placeholder="Sélectionner un schéma..."
              className="w-full"
              disabled={!selectedFile}
              itemTemplate={schemaOptionTemplate}
              valueTemplate={selectedSchemaTemplate}
            />

            {selectedSchema && (
              <div className="mt-3 p-3 surface-100 border-round">
                <div className="font-semibold mb-2">
                  Champs du template ({selectedSchema.fields.length}):
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedSchema.fields.map((field) => (
                    <Tag
                      key={field.key}
                      severity="secondary"
                      className="text-sm"
                    >
                      <span className="font-medium">{field.label}</span>
                      <span className="text-500 ml-1">
                        ({getFieldTypeLabel(field.type)})
                      </span>
                      {field.required && (
                        <span className="text-red-500 ml-1">*</span>
                      )}
                    </Tag>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-3 p-2 bg-yellow-50 border-round border-1 border-yellow-200">
          <div className="flex align-items-start gap-2">
            <i className="pi pi-info-circle text-yellow-600 mt-1" />
            <small className="text-yellow-700">
              Assurez-vous que le schéma sélectionné correspond aux placeholders
              du document DOCX importé.
            </small>
          </div>
        </div>
      </Card>

      {/* Continue button */}
      <Button
        label="Continuer"
        icon="pi pi-arrow-right"
        iconPos="right"
        className="w-full"
        size="large"
        disabled={!canContinue}
        onClick={handleContinue}
      />
    </div>
  );
}
