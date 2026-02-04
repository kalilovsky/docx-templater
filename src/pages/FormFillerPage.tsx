import React from "react";
/**
 * =============================================================================
 * FORM FILLER PAGE
 * =============================================================================
 * Main page for filling and exporting documents.
 *
 * FLOW:
 * 1. User uploads template DOCX
 * 2. Fields are extracted automatically from document metadata (via SuperDoc)
 * 3. Dynamic form is generated
 * 4. User fills form
 * 5. User clicks export → docxtemplater replaces {{placeholders}} and downloads
 * =============================================================================
 */

import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "primereact/toast";
import { Toolbar } from "primereact/toolbar";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import type { TemplateField, FormData } from "../types";
import { DocumentUploader } from "../components/template-editor";
import { DynamicForm } from "../components/form-filler";
import { EditorWrapper, type EditorWrapperRef } from "../components/template-editor";
import { saveAs } from "file-saver";
import { formatDate, formatNumber } from "../utils";

type PageState = "upload" | "extracting" | "form";

export function FormFillerPage(): React.ReactElement {
  const navigate = useNavigate();

  // Page state
  const [pageState, setPageState] = useState<PageState>("upload");

  // Document state
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentContent, setDocumentContent] = useState<ArrayBuffer | null>(null);

  // Fields extracted from document
  const [fields, setFields] = useState<TemplateField[]>([]);

  // Form state
  const [isProcessing, setIsProcessing] = useState(false);

  // Refs
  const toastRef = useRef<Toast>(null);
  const editorRef = useRef<EditorWrapperRef>(null);

  /**
   * Handle file upload - start extraction process.
   */
  const handleFileUpload = (file: File, arrayBuffer: ArrayBuffer): void => {
    setDocumentFile(file);
    setDocumentContent(arrayBuffer);
    setPageState("extracting");
    setFields([]);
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
   * Called when SuperDoc has extracted fields from the document.
   */
  const handleFieldsExtracted = useCallback((extractedFields: TemplateField[]): void => {
    setFields(extractedFields);

    if (extractedFields.length === 0) {
      toastRef.current?.show({
        severity: "warn",
        summary: "Aucun champ trouvé",
        detail: "Ce document ne contient pas de champs de template.",
        life: 5000,
      });
      setPageState("upload");
      return;
    }

    toastRef.current?.show({
      severity: "success",
      summary: "Champs détectés",
      detail: `${extractedFields.length} champ(s) trouvé(s)`,
      life: 3000,
    });
    setPageState("form");
  }, []);

  /**
   * Called when SuperDoc is ready - extract fields.
   */
  const handleEditorReady = useCallback((): void => {
    // Small delay to ensure fields are loaded
    setTimeout(() => {
      if (editorRef.current) {
        const extractedFields = editorRef.current.getFields();
        handleFieldsExtracted(extractedFields);
      }
    }, 500);
  }, [handleFieldsExtracted]);

  /**
   * Handle form submission - fill fields and export document.
   */
  const handleFormSubmit = async (data: FormData): Promise<void> => {
    if (!documentFile || !editorRef.current) {
      toastRef.current?.show({
        severity: "error",
        summary: "Erreur",
        detail: "Éditeur non initialisé",
        life: 5000,
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Convert FormData to string record for fillFields
      const stringData: Record<string, string> = {};
      for (const [key, value] of Object.entries(data)) {
        if (value instanceof Date) {
          stringData[key] = value.toLocaleDateString("fr-FR");
        } else if (value !== null && value !== undefined) {
          stringData[key] = String(value);
        } else {
          stringData[key] = "";
        }
      }

      // Fill fields using SuperDoc's annotate method
      editorRef.current.fillFields(stringData);

      // Small delay to ensure fields are updated
      await new Promise(resolve => setTimeout(resolve, 100));

      // Export the filled document
      const blob = await editorRef.current.exportDocument();
      const filename = documentFile.name.replace(".docx", "_rempli.docx");
      saveAs(blob, filename);

      toastRef.current?.show({
        severity: "success",
        summary: "Document généré",
        detail: filename,
        life: 3000,
      });
    } catch (error) {
      console.error("Generation error:", error);
      toastRef.current?.show({
        severity: "error",
        summary: "Erreur de génération",
        detail: error instanceof Error ? error.message : "Une erreur est survenue",
        life: 5000,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Reset to upload screen.
   */
  const handleReset = (): void => {
    setDocumentFile(null);
    setDocumentContent(null);
    setFields([]);
    setPageState("upload");
  };

  // Toolbar content
  const toolbarStart = (
    <div className="flex align-items-center gap-2">
      <i className="pi pi-file-export text-2xl text-primary" />
      <span className="text-xl font-semibold">Remplir un Document</span>
      {documentFile && pageState === "form" && (
        <span className="text-500 ml-2">- {documentFile.name}</span>
      )}
    </div>
  );

  const toolbarEnd = (
    <div className="flex gap-2">
      {pageState !== "upload" && (
        <Button
          label="Changer de template"
          icon="pi pi-refresh"
          severity="secondary"
          outlined
          onClick={handleReset}
          disabled={isProcessing}
        />
      )}
      <Button
        label="Éditeur"
        icon="pi pi-arrow-left"
        severity="info"
        outlined
        onClick={() => navigate("/editor")}
      />
    </div>
  );

  return (
    <div className="flex flex-column h-screen">
      <Toast ref={toastRef} />

      {/* Toolbar */}
      <Toolbar start={toolbarStart} end={toolbarEnd} className="border-noround" />

      {/* Main content */}
      <div className="flex-1 overflow-auto p-4">
        {pageState === "upload" && (
          <div className="flex flex-column gap-4 max-w-30rem mx-auto">
            <Card className="shadow-2">
              <div className="flex align-items-center gap-2 mb-3">
                <i className="pi pi-upload text-2xl text-primary" />
                <h3 className="m-0">Importer le template DOCX</h3>
              </div>

              <p className="text-500 mt-0 mb-3">
                Importez un template créé avec l'éditeur. Les champs seront
                automatiquement détectés.
              </p>

              <DocumentUploader
                onFileUpload={handleFileUpload}
                onError={handleUploadError}
              />
            </Card>
          </div>
        )}

        {pageState === "extracting" && (
          <div className="flex flex-column align-items-center justify-content-center" style={{ minHeight: "300px" }}>
            <i className="pi pi-spin pi-spinner text-4xl text-primary mb-3" />
            <p className="text-500">Extraction des champs en cours...</p>

            {/* Hidden editor for field extraction */}
            <div style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}>
              <EditorWrapper
                ref={editorRef}
                documentContent={documentContent}
                onReady={handleEditorReady}
                onFieldsChange={handleFieldsExtracted}
              />
            </div>
          </div>
        )}

        {pageState === "form" && fields.length > 0 && (
          <div className="flex gap-4 h-full">
            {/* Form panel */}
            <div className="flex-1 overflow-auto">
              <DynamicForm
                schema={{
                  id: "extracted",
                  name: documentFile?.name.replace(".docx", "") || "Template",
                  fields,
                  createdAt: new Date().toISOString(),
                }}
                onSubmit={handleFormSubmit}
                isProcessing={isProcessing}
                onBack={handleReset}
              />
            </div>

            {/* Hidden editor for filling and exporting */}
            <div style={{ position: "absolute", left: "-9999px", width: "1px", height: "1px", overflow: "hidden" }}>
              <EditorWrapper
                ref={editorRef}
                documentContent={documentContent}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
