/**
 * =============================================================================
 * DOCUMENT GENERATOR SERVICE
 * =============================================================================
 * Handles DOCX template processing with docxtemplater.
 *
 * RESPONSIBILITIES:
 * - Load DOCX template from ArrayBuffer
 * - Inject form data into placeholders
 * - Format values appropriately (dates, numbers)
 * - Export filled document as downloadable blob
 *
 * DEPENDENCIES:
 * - docxtemplater
 * - pizzip
 * - file-saver (for download)
 * =============================================================================
 */

import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import { saveAs } from "file-saver";
import type { FormData, TemplateField, FieldType } from "../types";
import { formatDate, formatNumber } from "../utils";

/**
 * Options for document generation.
 */
export interface GenerateOptions {
  /**
   * Field definitions for type-aware formatting.
   */
  fields: TemplateField[];

  /**
   * Date format string for date fields.
   * @default "dd/MM/yyyy"
   */
  dateFormat?: string;

  /**
   * Output filename (without extension).
   */
  outputName: string;
}

/**
 * Result of document generation.
 */
export interface GenerateResult {
  /**
   * The generated document as Blob.
   */
  blob: Blob;

  /**
   * Suggested filename for download.
   */
  filename: string;
}

/**
 * Format a value based on its field type for insertion into document.
 *
 * @param value - The raw value from form
 * @param type - The field type
 * @param dateFormatStr - Format string for dates
 * @returns Formatted string value for docxtemplater
 */
export function formatValueForDocument(
  value: string | number | Date | null,
  type: FieldType,
  dateFormatStr: string = "dd/MM/yyyy"
): string {
  if (value === null || value === undefined) {
    return "";
  }

  switch (type) {
    case "text":
      return String(value);

    case "number":
      if (typeof value === "number") {
        // Format with French locale but without forced decimals for integers
        return formatNumber(value, Number.isInteger(value) ? 0 : 2);
      }
      return String(value);

    case "date":
      if (value instanceof Date) {
        return formatDate(value, dateFormatStr);
      }
      // Try to parse string as date
      if (typeof value === "string" && value) {
        const parsed = new Date(value);
        if (!isNaN(parsed.getTime())) {
          return formatDate(parsed, dateFormatStr);
        }
      }
      return String(value);

    default:
      return String(value);
  }
}

/**
 * Prepare form data for docxtemplater.
 * Converts all values to strings in the expected format.
 *
 * @param formData - Raw form data
 * @param fields - Field definitions for type info
 * @param dateFormatStr - Date format string
 * @returns Object ready for docxtemplater render()
 */
export function prepareDataForTemplate(
  formData: FormData,
  fields: TemplateField[],
  dateFormatStr: string = "dd/MM/yyyy"
): Record<string, string> {
  // Create field type lookup
  const fieldTypeMap: Record<string, FieldType> = {};
  for (const field of fields) {
    fieldTypeMap[field.key] = field.type;
  }

  // Format each value
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(formData)) {
    const type = fieldTypeMap[key] || "text";
    result[key] = formatValueForDocument(value, type, dateFormatStr);
  }

  return result;
}

/**
 * Generate a filled document from template and form data.
 *
 * @param templateBuffer - DOCX template as ArrayBuffer
 * @param formData - Form data to inject
 * @param options - Generation options
 * @returns Promise resolving to GenerateResult
 * @throws Error if template is invalid or generation fails
 */
export async function generateDocument(
  templateBuffer: ArrayBuffer,
  formData: FormData,
  options: GenerateOptions
): Promise<GenerateResult> {
  try {
    // 1. Load template with PizZip
    const zip = new PizZip(templateBuffer);

    // 2. Initialize docxtemplater with double-brace delimiters
    // SuperDoc Template Builder uses {{fieldKey}} format
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: {
        start: "{{",
        end: "}}",
      },
    });

    // 3. Prepare data
    const data = prepareDataForTemplate(
      formData,
      options.fields,
      options.dateFormat
    );

    // 4. Render document
    doc.render(data);

    // 5. Generate output
    const blob = doc.getZip().generate({
      type: "blob",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });

    // 6. Return result
    return {
      blob,
      filename: `${options.outputName}_rempli.docx`,
    };
  } catch (error) {
    console.error("Error generating document:", error);

    // Check for template errors
    if (error instanceof Error && error.message.includes("templater")) {
      throw new Error(
        "Erreur dans le template: vérifiez que les champs correspondent aux placeholders du document."
      );
    }

    throw new Error(
      "Erreur lors de la génération du document. Veuillez réessayer."
    );
  }
}

/**
 * Download a generated document.
 *
 * @param result - Generation result from generateDocument
 */
export function downloadDocument(result: GenerateResult): void {
  saveAs(result.blob, result.filename);
}
