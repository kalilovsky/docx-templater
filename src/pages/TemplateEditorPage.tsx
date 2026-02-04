import React from "react";
/**
 * =============================================================================
 * TEMPLATE EDITOR PAGE
 * =============================================================================
 * Main page for creating and editing document templates.
 *
 * LAYOUT:
 * +------------------------------------------+
 * |  Header: Title + Actions                 |
 * +------------------------------------------+
 * |  Toolbar: Save, Export, etc.             |
 * +------------------------------------------+
 * |          |                               |
 * |  Field   |   SuperDoc Editor             |
 * |  List    |   (EditorWrapper)             |
 * |  Panel   |                               |
 * |  (20%)   |        (80%)                  |
 * |          |                               |
 * +------------------------------------------+
 * =============================================================================
 */

import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "primereact/toast";
import { Button } from "primereact/button";
import { Toolbar } from "primereact/toolbar";
import { saveAs } from "file-saver";
import type { TemplateField, TemplateSchema } from "../types";
import {
  DocumentUploader,
  EditorWrapper,
  FieldConfigDialog,
  FieldListPanel,
  SaveSchemaDialog,
  type EditorWrapperRef,
} from "../components/template-editor";
import { useTemplateStorage, createNewSchema } from "../hooks";

export function TemplateEditorPage(): React.ReactElement {
  const navigate = useNavigate();

  // Document state
  const [documentContent, setDocumentContent] = useState<ArrayBuffer | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  // Fields state
  const [fields, setFields] = useState<TemplateField[]>([]);
  const [selectedField, setSelectedField] = useState<TemplateField | null>(null);
  const [isFieldDialogOpen, setIsFieldDialogOpen] = useState(false);

  // Schema state
  const [currentSchemaId, setCurrentSchemaId] = useState<string | null>(null);
  const [currentSchemaName, setCurrentSchemaName] = useState<string | null>(null);
  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);

  // Refs
  const editorRef = useRef<EditorWrapperRef>(null);
  const toastRef = useRef<Toast>(null);

  // Hooks
  const { schemas, saveSchema } = useTemplateStorage();

  /**
   * Handle successful file upload.
   */
  const handleFileUpload = (file: File, arrayBuffer: ArrayBuffer): void => {
    setDocumentFile(file);
    setDocumentContent(arrayBuffer);
    // Reset fields for new document
    setFields([]);
    setCurrentSchemaId(null);
    setCurrentSchemaName(null);
    toastRef.current?.show({
      severity: "success",
      summary: "Document chargé",
      detail: file.name,
      life: 3000,
    });
  };

  /**
   * Handle upload error.
   */
  const handleUploadError = (error: string): void => {
    toastRef.current?.show({
      severity: "error",
      summary: "Erreur",
      detail: error,
      life: 5000,
    });
  };

  /**
   * Handle field insertion from editor (when field is inserted via Template Builder).
   * Using useCallback with functional update to avoid dependency on fields.
   */
  const handleFieldInsert = useCallback((field: TemplateField): void => {
    setFields((prev) => {
      // Check if field already exists
      if (prev.find((f) => f.key === field.key)) {
        return prev;
      }
      toastRef.current?.show({
        severity: "success",
        summary: "Champ ajouté",
        detail: field.label,
        life: 2000,
      });
      return [...prev, field];
    });
  }, []);

  /**
   * Handle fields change from editor (sync with Template Builder state).
   */
  const handleFieldsChange = useCallback((newFields: TemplateField[]): void => {
    setFields(newFields);
  }, []);

  /**
   * Handle field save from dialog (for editing existing fields).
   */
  const handleFieldSave = (field: TemplateField): void => {
    if (selectedField === null) {
      // Create mode: add new field and insert in document
      setFields((prev) => [...prev, field]);
      editorRef.current?.insertField(field);
      toastRef.current?.show({
        severity: "success",
        summary: "Champ ajouté",
        detail: field.label,
        life: 2000,
      });
    } else {
      // Edit mode: update existing field
      setFields((prev) =>
        prev.map((f) => (f.key === selectedField.key ? field : f))
      );
      editorRef.current?.updateField(selectedField.key, field);
      toastRef.current?.show({
        severity: "success",
        summary: "Champ modifié",
        detail: field.label,
        life: 2000,
      });
    }
    setSelectedField(null);
  };

  /**
   * Handle field edit request from panel.
   */
  const handleFieldEdit = (field: TemplateField): void => {
    setSelectedField(field);
    setIsFieldDialogOpen(true);
  };

  // Ref to track fields for use in stable callbacks
  const fieldsRef = useRef<TemplateField[]>(fields);
  fieldsRef.current = fields;

  /**
   * Handle field delete request from panel or editor.
   * Using useCallback with ref to avoid dependency on fields.
   */
  const handleFieldDelete = useCallback((fieldKey: string): void => {
    const field = fieldsRef.current.find((f) => f.key === fieldKey);
    setFields((prev) => prev.filter((f) => f.key !== fieldKey));
    editorRef.current?.removeField(fieldKey);
    if (field) {
      toastRef.current?.show({
        severity: "success",
        summary: "Champ supprimé",
        detail: field.label,
        life: 2000,
      });
    }
  }, []);

  /**
   * Handle field selection from editor.
   */
  const handleFieldSelect = useCallback((key: string): void => {
    const field = fieldsRef.current.find((f) => f.key === key);
    if (field) {
      setSelectedField(field);
    }
  }, []);

  /**
   * Handle editor ready event.
   */
  const handleEditorReady = useCallback((): void => {
    console.log("SuperDoc ready");
  }, []);

  /**
   * Handle add field button click from panel.
   */
  const handleAddFieldClick = (): void => {
    setSelectedField(null);
    setIsFieldDialogOpen(true);
  };

  /**
   * Handle save schema action.
   */
  const handleSaveClick = (): void => {
    if (fields.length === 0) {
      toastRef.current?.show({
        severity: "warn",
        summary: "Attention",
        detail: "Ajoutez au moins un champ avant de sauvegarder",
        life: 3000,
      });
      return;
    }
    setIsSaveDialogOpen(true);
  };

  /**
   * Handle save confirmation from dialog.
   */
  const handleSaveConfirm = (name: string, isUpdate: boolean): void => {
    let schema: TemplateSchema;

    if (isUpdate && currentSchemaId) {
      // Update existing
      schema = {
        id: currentSchemaId,
        name,
        fields,
        createdAt: schemas.find((s) => s.id === currentSchemaId)?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } else {
      // Create new
      schema = createNewSchema(name, fields);
    }

    const savedSchema = saveSchema(schema);
    setCurrentSchemaId(savedSchema.id);
    setCurrentSchemaName(savedSchema.name);

    toastRef.current?.show({
      severity: "success",
      summary: isUpdate ? "Schéma mis à jour" : "Schéma créé",
      detail: name,
      life: 3000,
    });
  };

  /**
   * Handle export template DOCX action.
   */
  const handleExportTemplate = async (): Promise<void> => {
    if (!editorRef.current) {
      return;
    }

    try {
      const blob = await editorRef.current.exportDocument({isFinalDoc:false});
      const fileName = documentFile
        ? documentFile.name.replace(".docx", "_template.docx")
        : "template.docx";
      saveAs(blob, fileName);

      toastRef.current?.show({
        severity: "success",
        summary: "Export réussi",
        detail: fileName,
        life: 3000,
      });
    } catch (error) {
      console.error("Export error:", error);
      toastRef.current?.show({
        severity: "error",
        summary: "Erreur d'export",
        detail: "Impossible d'exporter le document",
        life: 5000,
      });
    }
  };

  /**
   * Handle new document action.
   */
  const handleNewDocument = (): void => {
    setDocumentContent(null);
    setDocumentFile(null);
    setFields([]);
    setSelectedField(null);
    setCurrentSchemaId(null);
    setCurrentSchemaName(null);
  };

  // Toolbar content
  const toolbarStart = (
    <div className="flex align-items-center gap-2">
      <i className="pi pi-file-edit text-2xl text-primary" />
      <span className="text-xl font-semibold">Éditeur de Template</span>
      {currentSchemaName && (
        <span className="text-500 ml-2">- {currentSchemaName}</span>
      )}
    </div>
  );

  const toolbarEnd = (
    <div className="flex gap-2">
      <Button
        label="Nouveau"
        icon="pi pi-plus"
        severity="secondary"
        outlined
        onClick={handleNewDocument}
        disabled={!documentContent}
      />
      <Button
        label="Sauvegarder"
        icon="pi pi-save"
        onClick={handleSaveClick}
        disabled={!documentContent || fields.length === 0}
      />
      <Button
        label="Exporter"
        icon="pi pi-download"
        severity="success"
        onClick={handleExportTemplate}
        disabled={!documentContent}
      />
      <Button
        label="Remplir"
        icon="pi pi-arrow-right"
        severity="info"
        onClick={() => navigate("/filler")}
      />
    </div>
  );

  return (
    <div className="flex flex-column h-screen">
      <Toast ref={toastRef} />

      {/* Toolbar */}
      <Toolbar start={toolbarStart} end={toolbarEnd} className="border-noround" />

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {!documentContent ? (
          // Upload zone (full width when no document)
          <div className="flex-1 flex align-items-center justify-content-center p-5">
            <div className="w-full max-w-30rem">
              <DocumentUploader
                onFileUpload={handleFileUpload}
                onError={handleUploadError}
              />
            </div>
          </div>
        ) : (
          // Editor layout (sidebar + editor)
          <>
            {/* Field list sidebar */}
            <div className="w-20rem border-right-1 surface-border surface-ground">
              <FieldListPanel
                fields={fields}
                onEditField={handleFieldEdit}
                onDeleteField={handleFieldDelete}
                selectedFieldKey={selectedField?.key}
                onSelectField={setSelectedField}
                onAddField={handleAddFieldClick}
              />
            </div>

            {/* Editor area */}
            <div className="flex-1 overflow-auto">
              <EditorWrapper
                ref={editorRef}
                documentContent={documentContent}
                fields={fields}
                onFieldInsert={handleFieldInsert}
                onFieldsChange={handleFieldsChange}
                onFieldSelect={handleFieldSelect}
                onFieldDelete={handleFieldDelete}
                onReady={handleEditorReady}
              />
            </div>
          </>
        )}
      </div>

      {/* Dialogs */}
      <FieldConfigDialog
        visible={isFieldDialogOpen}
        onHide={() => {
          setIsFieldDialogOpen(false);
          setSelectedField(null);
        }}
        field={selectedField}
        onSave={handleFieldSave}
        existingKeys={fields.map((f) => f.key)}
        onBeforeInsert={() => {
          // Clear formatting before inserting field to avoid nesting SDT inside runs
          // editorRef.current?.clearFormatting();
        }}
      />

      <SaveSchemaDialog
        visible={isSaveDialogOpen}
        onHide={() => setIsSaveDialogOpen(false)}
        existingName={currentSchemaName || undefined}
        existingId={currentSchemaId || undefined}
        onSave={handleSaveConfirm}
        existingNames={schemas.map((s) => s.name)}
      />
    </div>
  );
}
