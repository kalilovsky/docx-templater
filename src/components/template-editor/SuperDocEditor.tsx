/**
 * =============================================================================
 * SUPERDOC EDITOR
 * =============================================================================
 * React wrapper for SuperDoc with custom VariablePlaceholder extension.
 *
 * DIFFERENCES FROM EditorWrapper:
 * - Uses SuperDoc core instead of SuperDocTemplateBuilder
 * - Inserts {{key}} text placeholders instead of SDT
 * - No fillFields method - filling done via docxtemplater
 * - Simpler, more predictable output for Word compatibility
 * =============================================================================
 */

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useCallback,
  useEffect,
  memo, useState,
} from "react";
import { Editor, getStarterExtensions } from "superdoc/super-editor";

import type { TemplateField } from "../../types";
import {
  VariablePlaceholderNode,
  type VariablePlaceholderAttrs,
} from "../../extensions/variable-placeholder";

// Import SuperDoc styles
import "superdoc/dist/style.css";
import VariablePlaceholderCommands, {setVariablePlaceholderCallbacks} from "../../extensions/variable-placeholder/VariablePlaceholderCommands.ts";

export interface SuperDocEditorProps {
  /**
   * DOCX file content as ArrayBuffer or File.
   */
  documentContent: ArrayBuffer | File | null;

  /**
   * Callback fired when SuperDoc is ready.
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
   */
  onFieldSelect?: (fieldKey: string) => void;

  /**
   * Callback fired when a field is deleted.
   */
  onFieldDelete?: (fieldKey: string) => void;

  /**
   * Current fields configuration from parent (for sync).
   */
  fields?: TemplateField[];
}

/**
 * Methods exposed via ref to parent components.
 */
export interface SuperDocEditorRef {
  /**
   * Export the current document as DOCX Blob.
   */
  exportDocument: () => Promise<Blob>;

  /**
   * Insert a field at the current cursor position.
   */
  insertField: (field: TemplateField) => void;

  /**
   * Remove a field from the document.
   */
  removeField: (fieldKey: string) => void;

  /**
   * Update a field's placeholder in the document.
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
}

/**
 * Convert ArrayBuffer to File object.
 */
function arrayBufferToFile(buffer: ArrayBuffer, filename: string): File {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  return new File([blob], filename, { type: blob.type });
}

/**
 * Convert VariablePlaceholderAttrs to TemplateField.
 */
function attrsToTemplateField(attrs: VariablePlaceholderAttrs): TemplateField {
  return {
    key: attrs.key,
    label: attrs.label,
    type: attrs.type,
    required: attrs.required,
  };
}

/**
 * Convert TemplateField to VariablePlaceholderAttrs.
 */
function templateFieldToAttrs(field: TemplateField): VariablePlaceholderAttrs {
  return {
    key: field.key,
    label: field.label,
    type: field.type,
    required: field.required,
  };
}

/**
 * Inner editor component that manages SuperDoc lifecycle.
 */
const SuperDocEditorInner = forwardRef<SuperDocEditorRef, SuperDocEditorProps>(
  function SuperDocEditorInner(
    {
      documentContent,
      onReady,
      onFieldInsert,
      onFieldsChange,
      onFieldSelect,
      onFieldDelete,
    },
    ref
  ) {
    // Unique ID for this editor instance (stable across renders)
    const [instanceId] = useState(() => `superdoc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

    // Container ref for SuperDoc
    const containerRef = useRef<HTMLDivElement>(null);

    // SuperDoc instance ref
    const superDocRef = useRef<Editor | null>(null);

    // Track if DOM is rendered (two-phase init pattern from official example)
    const [domReady, setDomReady] = useState(false);

    // Track document identity to prevent re-init on same document
    const documentIdRef = useRef<string | null>(null);

    // Store callbacks in refs to avoid recreating SuperDoc
    const onFieldInsertRef = useRef(onFieldInsert);
    const onFieldsChangeRef = useRef(onFieldsChange);
    const onFieldSelectRef = useRef(onFieldSelect);
    const onFieldDeleteRef = useRef(onFieldDelete);
    const onReadyRef = useRef(onReady);

    // Update callback refs
    useEffect(() => {
      onFieldInsertRef.current = onFieldInsert;
      onFieldsChangeRef.current = onFieldsChange;
      onFieldSelectRef.current = onFieldSelect;
      onFieldDeleteRef.current = onFieldDelete;
      onReadyRef.current = onReady;
    }, [onFieldInsert, onFieldsChange, onFieldSelect, onFieldDelete, onReady]);

    /**
     * Extract all VariablePlaceholder fields from the editor.
     */
    const extractFieldsFromEditor = useCallback(
      (superDoc: Editor): TemplateField[] => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const editor = superDoc.activeEditor as any;
        if (!editor) return [];

        const fields: TemplateField[] = [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        editor.state.doc.descendants((node: any) => {
          if (node.type.name === "variablePlaceholder") {
            fields.push(attrsToTemplateField(node.attrs as VariablePlaceholderAttrs));
          }
          return true;
        });

        return fields;
      },
      []
    );

    // Phase 1: Mark DOM as ready after first render
    useEffect(() => {
      setDomReady(true);
    }, []);

    // Track if component is mounted (survives StrictMode remount)
    const isMountedRef = useRef(true);
    // Track cleanup timeout for StrictMode handling
    const cleanupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Phase 2: Initialize SuperDoc when DOM is ready AND document is available
    useEffect(() => {
      // Cancel any pending cleanup from StrictMode
      if (cleanupTimeoutRef.current) {
        clearTimeout(cleanupTimeoutRef.current);
        cleanupTimeoutRef.current = null;
      }
      isMountedRef.current = true;

      // Wait for DOM to be ready
      if (!domReady) {
        console.log("[SuperDocEditor] Waiting for DOM to be ready");
        return;
      }

      if (!documentContent) {
        console.log("[SuperDocEditor] No document content");
        return;
      }

      // Generate a unique ID for this document to track identity
      const newDocId = documentContent instanceof File
        ? `${documentContent.name}-${documentContent.size}-${documentContent.lastModified}`
        : `arraybuffer-${documentContent.byteLength}`;

      // Check if already initialized for this document
      if (documentIdRef.current === newDocId && superDocRef.current) {
        console.log("[SuperDocEditor] Already initialized for this document");
        return;
      }

      // Verify DOM elements exist
      const editorEl = document.getElementById(instanceId);
      const toolbarEl = document.getElementById(`${instanceId}-toolbar`);

      if (!editorEl || !toolbarEl) {
        console.error("[SuperDocEditor] DOM elements not found!", {
          editorEl: !!editorEl,
          toolbarEl: !!toolbarEl,
          instanceId,
        });
        return;
      }

      console.log("[SuperDocEditor] Initializing SuperDoc", {
        instanceId,
        newDocId,
        previousDocId: documentIdRef.current,
      });

      // Clean up previous instance (for document change, not StrictMode)
      if (superDocRef.current) {
        console.log("[SuperDocEditor] Destroying previous instance for new document");
        superDocRef.current.destroy();
        superDocRef.current = null;
      }

      // Update document ID
      documentIdRef.current = newDocId;

      // Prepare document file
      const documentFile =
        documentContent instanceof File
          ? documentContent
          : arrayBufferToFile(documentContent, "template.docx");

      // Set up callbacks for the extension
      setVariablePlaceholderCallbacks({
        onInsert: (attrs: VariablePlaceholderAttrs) => {
          const field = attrsToTemplateField(attrs);
          onFieldInsertRef.current?.(field);
        },
        onDelete: (key: string) => {
          onFieldDeleteRef.current?.(key);
        },
        onSelect: (attrs: VariablePlaceholderAttrs | null) => {
          if (attrs) {
            onFieldSelectRef.current?.(attrs.key);
          }
        },
      });

      const initEditor = async () => {
        // @ts-ignore
        const [content, media, mediaFiles, fonts] = await Editor.loadXmlData(documentFile);

        const config: {
          element?: HTMLElement;
          content?: string | object;
          extensions?: any[];
          editable?: boolean;
          autofocus?: boolean | 'start' | 'end' | 'all' | number;
          [key: string]: any;
        } = {
          mode:"docx",
          documentMode: "editing",
          element: containerRef.current!,
          documentId: "doc-123",
          extensions: [VariablePlaceholderNode, VariablePlaceholderCommands,  ...getStarterExtensions()],
          fileSource: documentFile,
          content,
          media,
          mediaFiles,
          fonts,
          pagination: true,
          onReady: () => {
            console.log("[SuperDocEditor] onReady callback fired!");
            console.log("[SuperDocEditor] activeEditor:", superDocRef.current?.activeEditor);
            onReadyRef.current?.();

            // Initial field extraction
            setTimeout(() => {
              if (superDocRef.current && isMountedRef.current) {
                const fields = extractFieldsFromEditor(superDocRef.current);
                console.log("[SuperDocEditor] Extracted fields:", fields);
                onFieldsChangeRef.current?.(fields);
              }
            }, 100);
          },
          onEditorCreate: (event: unknown) => {
            console.log("[SuperDocEditor] onEditorCreate:", event);
          },
        };

        console.log("[SuperDocEditor] Creating SuperDoc with config:", config);

        const superDoc = new Editor(config);
        superDocRef.current = superDoc;

        console.log("[SuperDocEditor] SuperDoc instance created");

        // Listen for editor updates to sync fields
        superDoc.on("editorUpdate", () => {
          if (isMountedRef.current) {
            const fields = extractFieldsFromEditor(superDoc);
            onFieldsChangeRef.current?.(fields);
          }
        });
      }

      initEditor()
      // Build config with instance-specific selectors
      // eslint-disable-next-line @typescript-eslint/no-explicit-any


      // Cleanup on unmount - use timeout to survive StrictMode remount
      return () => {
        console.log("[SuperDocEditor] Cleanup scheduled");
        isMountedRef.current = false;

        // Delay cleanup to allow StrictMode remount to cancel it
        cleanupTimeoutRef.current = setTimeout(() => {
          console.log("[SuperDocEditor] Actual cleanup executing");
          if (superDocRef.current) {
            superDocRef.current.destroy();
            superDocRef.current = null;
          }
          documentIdRef.current = null;
        }, 0);
      };
    }, [domReady, documentContent, instanceId, extractFieldsFromEditor]);

    // Final cleanup on actual unmount (component destroyed)
    useEffect(() => {
      return () => {
        // Clear any pending timeout
        if (cleanupTimeoutRef.current) {
          clearTimeout(cleanupTimeoutRef.current);
        }
        // Force cleanup
        if (superDocRef.current) {
          superDocRef.current.destroy();
          superDocRef.current = null;
        }
      };
    }, []);

    // Expose methods via ref
    useImperativeHandle(
      ref,
      () => ({
        exportDocument: async (): Promise<Blob> => {
          if (!superDocRef.current) {
            throw new Error("Editor not initialized");
          }


          const result = await superDocRef.current.exportDocx({
            isFinalDoc: true,
            exportType: "docx" as unknown as ["docx"],
            triggerDownload: false,
          });

          if (result instanceof Blob) {
            return result;
          }

          throw new Error("Failed to export document");
        },

        insertField: (field: TemplateField) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const editor = superDocRef.current;
          if (!editor) {
            console.warn("[insertField] Editor not initialized");
            return;
          }

          const attrs = templateFieldToAttrs(field);
          // Use the command (following SuperDoc pattern)
          if (editor.commands?.insertVariablePlaceholder) {
            console.log("[insertField] Calling insertVariablePlaceholder command with:", attrs);
            const result = editor.commands.insertVariablePlaceholder(attrs);
            console.log("[insertField] Command result:", result);
          } else {
            console.error("[insertField] insertVariablePlaceholder command not available");
          }
        },

        removeField: (fieldKey: string) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const editor = superDocRef.current?.activeEditor as any;
          if (!editor) {
            console.warn("Editor not initialized");
            return;
          }

          if (editor.commands?.deleteVariablePlaceholder) {
            editor.commands.deleteVariablePlaceholder(fieldKey);
          } else if (editor.view) {
            // Fallback: manual deletion
            const { state, view } = editor;
            let tr = state.tr;
            let deleted = false;

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            state.doc.descendants((node: any, pos: number) => {
              if (
                node.type.name === "variablePlaceholder" &&
                (node.attrs as VariablePlaceholderAttrs).key === fieldKey
              ) {
                tr = tr.delete(pos, pos + node.nodeSize);
                deleted = true;
                return false;
              }
              return true;
            });

            if (deleted) {
              view.dispatch(tr);
            }
          }
        },

        updateField: (oldKey: string, newField: TemplateField) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const editor = superDocRef.current?.activeEditor as any;
          if (!editor) {
            console.warn("Editor not initialized");
            return;
          }

          const newAttrs = templateFieldToAttrs(newField);

          if (editor.commands?.updateVariablePlaceholder) {
            editor.commands.updateVariablePlaceholder(oldKey, newAttrs);
          } else if (editor.view) {
            // Fallback: manual update
            const { state, view } = editor;
            let tr = state.tr;
            let updated = false;

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            state.doc.descendants((node: any, pos: number) => {
              if (
                node.type.name === "variablePlaceholder" &&
                (node.attrs as VariablePlaceholderAttrs).key === oldKey
              ) {
                tr = tr.setNodeMarkup(pos, undefined, newAttrs);
                updated = true;
                return false;
              }
              return true;
            });

            if (updated) {
              view.dispatch(tr);
            }
          }
        },

        getFields: (): TemplateField[] => {
          if (!superDocRef.current) {
            return [];
          }
          return extractFieldsFromEditor(superDocRef.current);
        },

        selectField: (fieldKey: string) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const editor = superDocRef.current?.activeEditor as any;
          if (!editor) {
            console.warn("Editor not initialized");
            return;
          }

          if (editor.commands?.selectVariablePlaceholder) {
            editor.commands.selectVariablePlaceholder(fieldKey);
          } else if (editor.view) {
            // Fallback: manual selection
            const { state, view } = editor;

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            state.doc.descendants((node: any, pos: number) => {
              if (
                node.type.name === "variablePlaceholder" &&
                (node.attrs as VariablePlaceholderAttrs).key === fieldKey
              ) {
                const selection = state.selection.constructor.near(
                  state.doc.resolve(pos)
                );
                const tr = state.tr.setSelection(selection);
                view.dispatch(tr);
                view.focus();
                return false;
              }
              return true;
            });
          }
        },
      }),
      [extractFieldsFromEditor]
    );

    if (!documentContent) {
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
      <div className="superdoc-wrapper flex flex-column w-full h-full" style={{ minHeight: "500px" }}>
        {/* Toolbar container */}
        <div id={`${instanceId}-toolbar`} className="superdoc-toolbar" />
        {/* Editor container */}
        <div
          id={instanceId}
          ref={containerRef}
          className="superdoc-container flex-1"
          style={{ overflow: "auto" }}
        />
      </div>
    );
  }
);

/**
 * Memoized SuperDocEditor that only re-renders when documentContent changes.
 */
export const SuperDocEditor = memo(SuperDocEditorInner, (prevProps, nextProps) => {
  return prevProps.documentContent === nextProps.documentContent;
});
