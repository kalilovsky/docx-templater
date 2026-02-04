/**
 * =============================================================================
 * EDITOR WRAPPER
 * =============================================================================
 * Wrapper component for SuperDoc Template Builder integration.
 *
 * RESPONSIBILITIES:
 * - Initialize Template Builder with document content
 * - Handle field insertion via {{ trigger
 * - Expose ref for parent to access template methods
 * - Sync fields between Template Builder and parent state
 * =============================================================================
 */

import React, {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  useCallback,
  useMemo,
  memo,
  useEffect,
} from "react";
import SuperDocTemplateBuilder, {
  type SuperDocTemplateBuilderHandle,
  type TemplateField as TBTemplateField,
  type FieldDefinition,
} from "@superdoc-dev/template-builder";
import type { TemplateField } from "../../types";

// Import SuperDoc styles
import "superdoc/dist/style.css";

/**
 * Metadata stored in field's tag/metadata for type and validation info.
 */
interface FieldMetadata {
  type: "text" | "date" | "number";
  required: boolean;
}

/**
 * Parse field metadata from the tag JSON string.
 * @param tag - JSON string from TemplateField.tag
 * @returns Parsed metadata or defaults
 */
function parseFieldMetadata(tag: string | undefined): FieldMetadata {
  if (!tag) {
    return { type: "text", required: false };
  }
  try {
    const parsed = JSON.parse(tag);
    return {
      type: parsed.type || "text",
      required: parsed.required || false,
    };
  } catch {
    return { type: "text", required: false };
  }
}

/**
 * Convert a SuperDoc TBTemplateField to our TemplateField format.
 * Extracts metadata from the tag field.
 */
function convertTBFieldToTemplateField(tbField: TBTemplateField): TemplateField {
  const metadata = parseFieldMetadata(tbField.tag);
  return {
    key: String(tbField.id),
    label: tbField.alias || String(tbField.id),
    type: metadata.type,
    required: metadata.required,
  };
}

export interface EditorWrapperProps {
  /**
   * DOCX file content as ArrayBuffer or File.
   * When this changes, the editor reloads with new content.
   */
  documentContent: ArrayBuffer | File | null;

  /**
   * Callback fired when Template Builder is ready.
   */
  onReady?: () => void;

  /**
   * Callback fired when a field is inserted in the document.
   */
  onFieldInsert?: (field: TemplateField) => void;

  /**
   * Callback fired when fields change in the document.
   */
  onFieldsChange?: (fields: TemplateField[]) => void;

  /**
   * Callback fired when a field is selected in the document.
   * @param fieldKey - The key of the selected field
   */
  onFieldSelect?: (fieldKey: string) => void;

  /**
   * Callback fired when a field is deleted.
   */
  onFieldDelete?: (fieldKey: string) => void;

  /**
   * Current fields configuration from parent.
   */
  fields?: TemplateField[];
}

/**
 * Methods exposed via ref to parent components.
 */
export interface EditorWrapperRef {
  /**
   * Export the current document as DOCX Blob.
   * @returns Promise resolving to the DOCX file as Blob
   */
  exportDocument: ( options:{isFinalDoc: boolean}) => Promise<Blob>;

  /**
   * Insert a field at the current cursor position.
   * @param field - The configured field to insert
   */
  insertField: (field: TemplateField) => void;

  /**
   * Remove a field from the document.
   * @param fieldKey - The key of the field to remove
   */
  removeField: (fieldKey: string) => void;

  /**
   * Update a field's placeholder in the document.
   * @param oldKey - The current key
   * @param newField - The updated field configuration
   */
  updateField: (oldKey: string, newField: TemplateField) => void;

  /**
   * Get all fields currently in the document.
   */
  getFields: () => TemplateField[];

  /**
   * Select a field in the document.
   */
  selectField: (fieldKey: string) => void;

  /**
   * Fill fields with data using SuperDoc's annotate method.
   * @param data - Record of field keys to values
   */
  fillFields: (data: Record<string, string>) => void;

  /**
   * Clear all formatting at current cursor position.
   * Call this before inserting a field to avoid nesting issues.
   */
  clearFormatting: () => void;
}

/**
 * Convert ArrayBuffer to File object for Template Builder
 */
function arrayBufferToFile(buffer: ArrayBuffer, filename: string): File {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  return new File([blob], filename, { type: blob.type });
}

// Inner component that holds the actual Template Builder
interface InnerEditorProps {
  documentFile: File;
  documentId: string;
  onReady: () => void;
  onFieldInsert: (field: TBTemplateField) => void;
  onFieldSelect: (field: TBTemplateField | null) => void;
  onFieldsChange: (fields: TBTemplateField[]) => void;
  onFieldDelete: (fieldId: string | number) => void;
  onFieldCreate: (field: FieldDefinition) => Promise<FieldDefinition | void>;
  builderRef: React.RefObject<SuperDocTemplateBuilderHandle | null>;
}

const InnerEditor = memo(function InnerEditor({
  documentFile,
  documentId,
  onReady,
  onFieldInsert,
  onFieldSelect,
  onFieldsChange,
  onFieldDelete,
  onFieldCreate,
  builderRef,
}: InnerEditorProps) {
  return (
    <SuperDocTemplateBuilder
      key={documentId}
      ref={builderRef}

      document={{
        source: documentFile,
        mode: "editing",
      }}
      fields={{
        allowCreate: true,
      }}
      menu={{
        trigger: "{{",
        // component:FieldConfigDialog
      }}
      list={{ position: "right" }}
      onReady={onReady}
      onFieldInsert={onFieldInsert}
      onFieldSelect={onFieldSelect}
      onFieldsChange={onFieldsChange}
      onFieldDelete={onFieldDelete}
      onFieldCreate={onFieldCreate}
    />
  );
}, (prevProps, nextProps) => {
  // Only re-render if the document changes
  return prevProps.documentId === nextProps.documentId;
});

/**
 * EditorWrapper component with forwarded ref.
 * Wrapped in memo to prevent re-renders when only callbacks/fields change.
 */
const EditorWrapperInner = forwardRef<EditorWrapperRef, EditorWrapperProps>(
  function EditorWrapperInner(
    {
      documentContent,
      onReady,
      onFieldInsert,
      onFieldsChange,
      onFieldSelect,
      onFieldDelete,
      fields = [],
    },
    ref
  ) {
    const builderRef = useRef<SuperDocTemplateBuilderHandle>(null);

    // Store a stable reference to fields for use in callbacks
    const fieldsRef = useRef<TemplateField[]>(fields);

    // Update fieldsRef in an effect to avoid issues during render
    useEffect(() => {
      fieldsRef.current = fields;
    }, [fields]);

    // Store callbacks in refs to avoid re-creating them
    const onFieldInsertRef = useRef(onFieldInsert);
    const onFieldsChangeRef = useRef(onFieldsChange);
    const onFieldSelectRef = useRef(onFieldSelect);
    const onFieldDeleteRef = useRef(onFieldDelete);
    const onReadyRef = useRef(onReady);

    // Update callback refs in an effect to avoid issues during render
    useEffect(() => {
      onFieldInsertRef.current = onFieldInsert;
      onFieldsChangeRef.current = onFieldsChange;
      onFieldSelectRef.current = onFieldSelect;
      onFieldDeleteRef.current = onFieldDelete;
      onReadyRef.current = onReady;
    }, [onFieldInsert, onFieldsChange, onFieldSelect, onFieldDelete, onReady]);

    // Track document identity - only changes when a new document is loaded
    const [documentId, setDocumentId] = useState<string | null>(null);
    const initialDocumentRef = useRef<ArrayBuffer | File | null>(null);

    // Only set document ID once when component mounts with a document
    // This ensures the editor never reloads unless component is remounted
    useEffect(() => {
      if (documentContent !== null && initialDocumentRef.current === null) {
        initialDocumentRef.current = documentContent;
        setDocumentId(`doc-${Date.now()}`);
      }
    }, [documentContent]);

    // Memoize the document file
    const documentFile = useMemo(() => {
      if (!documentContent) return null;
      if (documentContent instanceof File) return documentContent;
      return arrayBufferToFile(documentContent, "template.docx");
    }, [documentContent]);

    // Stable callbacks that use refs
    const handleReady = useCallback(() => {
      onReadyRef.current?.();
    }, []);

    const handleFieldSelect = useCallback((field: TBTemplateField | null) => {
      if (field) {
        onFieldSelectRef.current?.(String(field.id));
      }
    }, []);

    const handleFieldInsert = useCallback((tbField: TBTemplateField) => {
      // Convert TB field to our format, extracting metadata from tag
      const field = convertTBFieldToTemplateField(tbField);
      console.log("Field inserted:", field);
      console.log('tbField', tbField);
      onFieldInsertRef.current?.(field);
    }, []);

    const handleFieldsChange = useCallback((templateFields: TBTemplateField[]) => {
      // Convert all TB fields, extracting metadata from tag
      const convertedFields: TemplateField[] = templateFields.map(convertTBFieldToTemplateField);
      onFieldsChangeRef.current?.(convertedFields);
    }, []);

    const handleFieldDelete = useCallback((fieldId: string | number) => {
      onFieldDeleteRef.current?.(String(fieldId));
    }, []);

    const handleFieldCreate = useCallback(
      async (field: FieldDefinition): Promise<FieldDefinition | void> => {
        // Clear formatting before inserting field to avoid nesting SDT inside runs
        const superDoc = builderRef.current?.getSuperDoc();
        const editor = superDoc?.activeEditor;
        if (editor?.commands?.unsetAllMarks) {
          editor.commands.unsetAllMarks();
        }

        const key = field.label
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]/g, "_")
          .replace(/_+/g, "_")
          .replace(/^_|_$/g, "");

        // Store default metadata - user can edit later via FieldConfigDialog
        const metadata: FieldMetadata = {
          type: "text",
          required: false,
        };

        return {
          ...field,
          id: key,
          metadata,
        };
      },
      []
    );

    // Expose methods via ref
    useImperativeHandle(
      ref,
      () => ({
        exportDocument: async (options): Promise<Blob> => {
          if (!builderRef.current) {
            throw new Error("Editor not initialized");
          }

          const superDoc = builderRef.current.getSuperDoc();

          if(!superDoc) {
            throw new Error("SuperDoc editor not available");
          }

          console.log(
            "Exporting document with options:",
            JSON.stringify(options, null, 2)
          )

          const result = await superDoc.exportEditorsToDOCX({
            ...options,
          });

          if (result[0] instanceof Blob) {
            return result[0];
          }

          throw new Error("Failed to export document");
        },

        insertField: (field: TemplateField) => {
          if (!builderRef.current) {
            console.warn("Editor not initialized");
            return;
          }

          // Include metadata for type and required
          const metadata: FieldMetadata = {
            type: field.type,
            required: field.required,
          };

          builderRef.current.insertField({
            id: field.key,
            alias: field.label,
            label: field.label,
            metadata,
          });
        },

        removeField: (fieldKey: string) => {
          if (!builderRef.current) {
            console.warn("Editor not initialized");
            return;
          }

          builderRef.current.deleteField(fieldKey);
        },

        updateField: (oldKey: string, newField: TemplateField) => {
          if (!builderRef.current) {
            console.warn("Editor not initialized");
            return;
          }

          // Serialize metadata as JSON string in tag field
          const metadata: FieldMetadata = {
            type: newField.type,
            required: newField.required,
          };

          builderRef.current.updateField(oldKey, {
            alias: newField.label,
            tag: JSON.stringify(metadata),
          });
        },

        getFields: (): TemplateField[] => {
          if (!builderRef.current) {
            return [];
          }

          // Extract fields from document and parse metadata from tag
          const templateFields = builderRef.current.getFields();
          return templateFields.map(convertTBFieldToTemplateField);
        },

        selectField: (fieldKey: string) => {
          if (!builderRef.current) {
            console.warn("Editor not initialized");
            return;
          }

          builderRef.current.selectField(fieldKey);
        },

        fillFields: (data: Record<string, string>) => {
          if (!builderRef.current) {
            console.warn("Editor not initialized");
            return;
          }

          // Get the underlying SuperDoc editor instance
          const superDoc = builderRef.current.getSuperDoc();
          if (!superDoc) {
            console.warn("SuperDoc editor not available");
            return;
          }

          const editor = superDoc.activeEditor;

          if (!editor) {
            console.warn("No active editor");
            return;
          }

          // Get all structured content tags from the document
          const allTags = editor.helpers?.structuredContentCommands?.getStructuredContentTags?.(editor.state);
          if (!allTags || allTags.length === 0) {
            console.warn("No structured content tags found in document");
            return;
          }

          console.log("All SDT tags:", allTags);

          // Update each field by finding the matching SDT
          for (const [fieldKey, value] of Object.entries(data)) {
            // Find SDT by ID directly (if fieldKey is the numeric ID)
            // OR by alias (if fieldKey matches the alias/label)
            const sdt = allTags.find(({ node }: { node: { attrs: { id: string | number; alias?: string } } }) =>
              String(node.attrs.id) === fieldKey || node.attrs.alias === fieldKey
            );

            if (sdt) {
              const sdtId = sdt.node.attrs.id;
              console.log(`Updating SDT id="${sdtId}" (matched by key="${fieldKey}") with value="${value}"`);

              if (editor.commands?.updateStructuredContentById) {
                editor.commands.updateStructuredContentById(sdtId, {
                  text: value,
                  preserveStyle: true,
                });
              } else {
                console.warn("updateStructuredContentById command not available");
              }
            } else {
              console.warn(`No SDT found for field key "${fieldKey}"`);
            }
          }
        },

        clearFormatting: () => {
          if (!builderRef.current) {
            console.warn("Editor not initialized");
            return;
          }

          const superDoc = builderRef.current.getSuperDoc();
          const editor = superDoc?.activeEditor;

          if (editor?.commands?.unsetAllMarks) {
            editor.commands.unsetAllMarks();
            console.log("Formatting cleared");
          } else {
            console.warn("unsetAllMarks command not available");
          }
        },
      }),
      []
    );

    if (!documentContent || !documentFile || !documentId) {
      return (
        <div className="flex align-items-center justify-content-center h-full text-500">
          <div className="text-center">
            <i className="pi pi-file-word text-6xl mb-3" />
            <p>Aucun document chargé</p>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full h-full" style={{ minHeight: "500px" }}>
        <InnerEditor
          documentFile={documentFile}
          documentId={documentId}
          onReady={handleReady}
          onFieldInsert={handleFieldInsert}
          onFieldSelect={handleFieldSelect}
          onFieldsChange={handleFieldsChange}
          onFieldDelete={handleFieldDelete}
          onFieldCreate={handleFieldCreate}
          builderRef={builderRef}
        />
      </div>
    );
  }
);

/**
 * Memoized EditorWrapper that only re-renders when documentContent changes.
 * This prevents SuperDoc from reloading when only fields or callbacks change.
 */
export const EditorWrapper = memo(EditorWrapperInner, (prevProps, nextProps) => {
  // Only re-render if documentContent reference changes
  // Other props use refs internally, so they don't need to trigger re-renders
  return prevProps.documentContent === nextProps.documentContent;
});
