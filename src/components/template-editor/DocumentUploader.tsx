import React from "react";
/**
 * =============================================================================
 * DOCUMENT UPLOADER
 * =============================================================================
 * Drag & drop zone for DOCX file upload.
 *
 * RESPONSIBILITIES:
 * - Accept DOCX files only (validate MIME type and extension)
 * - Provide visual feedback during drag operations
 * - Convert file to ArrayBuffer for SuperDoc
 * - Display error messages for invalid files
 * =============================================================================
 */

import { useState, useRef, type ReactNode, type DragEvent } from "react";
import { Button } from "primereact/button";

export interface DocumentUploaderProps {
  /**
   * Callback fired when a valid DOCX file is uploaded.
   * @param file - The uploaded File object
   * @param arrayBuffer - The file content as ArrayBuffer (ready for SuperDoc)
   */
  onFileUpload: (file: File, arrayBuffer: ArrayBuffer) => void;

  /**
   * Callback fired when an error occurs during upload.
   * @param error - Error message to display
   */
  onError: (error: string) => void;

  /**
   * Optional: Custom content to display in the dropzone
   */
  children?: ReactNode;

  /**
   * Whether a file is currently loaded (changes UI state)
   */
  hasFile?: boolean;

  /**
   * Optional: CSS class for styling
   */
  className?: string;
}

/**
 * Validates that a file is a DOCX document.
 * @param file - File to validate
 * @returns true if valid DOCX, false otherwise
 */
export function isValidDocxFile(file: File): boolean {
  const validExtension = file.name.toLowerCase().endsWith(".docx");
  const validMimeType =
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.type === "application/octet-stream" || // Sometimes browsers report this
    file.type === ""; // Some browsers don't report MIME type

  return validExtension && (validMimeType || file.type === "");
}

/**
 * Reads a File as ArrayBuffer.
 * @param file - File to read
 * @returns Promise resolving to ArrayBuffer
 */
export async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read file as ArrayBuffer"));
      }
    };
    reader.onerror = () => {
      reject(new Error("Error reading file"));
    };
    reader.readAsArrayBuffer(file);
  });
}

export function DocumentUploader({
  onFileUpload,
  onError,
  children,
  hasFile = false,
  className = "",
}: DocumentUploaderProps): React.ReactElement {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!isValidDocxFile(file)) {
      onError(
        "Format de fichier invalide. Veuillez sélectionner un fichier .docx"
      );
      return;
    }

    setIsProcessing(true);
    try {
      const arrayBuffer = await readFileAsArrayBuffer(file);
      onFileUpload(file, arrayBuffer);
    } catch (error) {
      onError("Erreur lors de la lecture du fichier. Veuillez réessayer.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
    // Reset input so the same file can be selected again
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div
      className={`border-2 border-dashed border-round p-5 text-center cursor-pointer transition-colors transition-duration-200 ${
        isDragOver
          ? "border-primary bg-primary-50"
          : "border-400 hover:border-primary"
      } ${className}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleInputChange}
        style={{ display: "none" }}
      />

      {isProcessing ? (
        <div className="flex flex-column align-items-center gap-3">
          <i className="pi pi-spin pi-spinner text-4xl text-primary" />
          <p className="m-0 text-600">Chargement du fichier...</p>
        </div>
      ) : children ? (
        children
      ) : (
        <div className="flex flex-column align-items-center gap-3">
          <i
            className={`pi ${hasFile ? "pi-refresh" : "pi-cloud-upload"} text-4xl text-primary`}
          />
          <div>
            <p className="m-0 text-lg font-semibold">
              {hasFile
                ? "Remplacer le document"
                : "Glissez-déposez votre fichier DOCX ici"}
            </p>
            <p className="m-0 mt-2 text-600">ou cliquez pour sélectionner</p>
          </div>
          <Button
            type="button"
            label={hasFile ? "Changer de fichier" : "Parcourir"}
            icon="pi pi-folder-open"
            outlined
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
          />
        </div>
      )}
    </div>
  );
}
