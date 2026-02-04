# Technical Task Plan — POC Document Templating

**Author**: Tech Lead Front End
**Based on**: Architect's POC Plan
**Target**: Development Team

---

## Table of Contents

1. [Prerequisites & Spike](#prerequisites--spike)
2. [Types & Interfaces](#types--interfaces)
3. [Phase 0 — Project Setup](#phase-0--project-setup)
4. [Phase 1 — Upload & Display DOCX](#phase-1--upload--display-docx)
5. [Phase 2 — Field Insertion](#phase-2--field-insertion)
6. [Phase 3 — Schema Persistence](#phase-3--schema-persistence)
7. [Phase 4 — Dynamic Form](#phase-4--dynamic-form)
8. [Phase 5 — Document Generation](#phase-5--document-generation)

---

## Prerequisites & Spike

> **BLOCKING**: Before starting any phase, the spike must be validated.

### Spike Checklist

| # | Test | Expected Result | Status |
|---|------|-----------------|--------|
| 1 | SuperDoc + React 19 compatibility | Component renders, DOCX displays correctly | ⬜ |
| 2 | template-builder `{{` trigger | Field insertion works, placeholder visible in exported DOCX XML | ⬜ |
| 3 | docxtemplater integration | Template with placeholders renders correctly with test data | ⬜ |

**Spike deliverable**: A simple test file `/src/__spike__/SpikeTest.tsx` validating all 3 points.

---

## Types & Interfaces

> **File**: `/src/types/template.types.ts`

```typescript
/**
 * =============================================================================
 * TEMPLATE TYPES
 * =============================================================================
 * Core type definitions for the Document Templating POC.
 * These types are the contract between all components.
 * =============================================================================
 */

/**
 * Supported field types for template placeholders.
 * - "text": Free text input
 * - "date": Date picker (format: dd/MM/yyyy for display, ISO for storage)
 * - "number": Numeric input with optional decimals
 */
export type FieldType = "text" | "date" | "number";

/**
 * Represents a single dynamic field in a template.
 * This is the unit of configuration for each placeholder.
 */
export interface TemplateField {
  /**
   * Unique identifier for the field.
   * Used as placeholder key in DOCX (e.g., {{nom_salarie}})
   * Convention: snake_case, lowercase, no special chars except underscore
   * Auto-generated from label but editable by user
   */
  key: string;

  /**
   * Human-readable label displayed in forms and UI.
   * Example: "Nom du salarié"
   */
  label: string;

  /**
   * Data type of the field, determines:
   * - The form input component rendered
   * - The validation rules applied
   * - The formatting on export
   */
  type: FieldType;

  /**
   * If true, the field must have a value before export.
   * Validation will block export if empty.
   */
  required: boolean;
}

/**
 * Complete schema for a saved template.
 * Stored in localStorage (without the DOCX file itself).
 */
export interface TemplateSchema {
  /** UUID v4 - generated on creation */
  id: string;

  /** User-defined name for the template (e.g., "Contrat CDI") */
  name: string;

  /** Ordered list of fields defined in this template */
  fields: TemplateField[];

  /** ISO 8601 date string - set on creation */
  createdAt: string;

  /** ISO 8601 date string - updated on each save */
  updatedAt?: string;
}

/**
 * Form data collected from user input.
 * Keys match TemplateField.key, values are the user inputs.
 */
export type FormData = Record<string, string | number | Date | null>;

/**
 * Validation result for a single field.
 */
export interface FieldValidationResult {
  key: string;
  isValid: boolean;
  errorMessage?: string;
}

/**
 * Complete validation result for a form.
 */
export interface FormValidationResult {
  isValid: boolean;
  errors: FieldValidationResult[];
}
```

---

## Phase 0 — Project Setup

### Task 0.1: Initialize React Project

**Assignee**: Dev 1
**Estimate**: —
**Dependencies**: None

**Instructions**:
1. Create React 19 project with Vite + TypeScript
2. Configure strict TypeScript settings

```bash
# Commands to run
npm create vite@latest poc-doc-template -- --template react-ts
cd poc-doc-template
```

**tsconfig.json additions**:
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

**Acceptance**: `npm run dev` starts without errors.

---

### Task 0.2: Install Dependencies

**Assignee**: Dev 1
**Dependencies**: Task 0.1

**Packages to install**:

```bash
# UI Framework
npm install primereact primeicons primeflex

# Document editing
npm install @harbour-enterprises/superdoc
npm install @superdoc-dev/template-builder

# Document generation
npm install docxtemplater pizzip
npm install --save-dev @types/pizzip

# Routing
npm install react-router-dom

# Utilities
npm install uuid
npm install --save-dev @types/uuid

# File saving
npm install file-saver
npm install --save-dev @types/file-saver
```

**Acceptance**: All packages installed, no peer dependency conflicts.

---

### Task 0.3: Configure Routing & Layout

**Assignee**: Dev 1
**Dependencies**: Task 0.2

**File**: `/src/App.tsx`

```typescript
/**
 * Main application entry point.
 * Configures routing between the two main screens:
 * - /editor : Template creation and field placement
 * - /filler : Form filling and document generation
 */

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { TemplateEditorPage } from "./pages/TemplateEditorPage";
import { FormFillerPage } from "./pages/FormFillerPage";

// PrimeReact theme and styles
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "primeflex/primeflex.css";

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        {/* Redirect root to editor */}
        <Route path="/" element={<Navigate to="/editor" replace />} />

        {/* Screen 1: Template Editor */}
        <Route path="/editor" element={<TemplateEditorPage />} />

        {/* Screen 2: Form Filler */}
        <Route path="/filler" element={<FormFillerPage />} />
      </Routes>
    </BrowserRouter>
  );
}
```

**Acceptance**: Both routes accessible, no console errors.

---

### Task 0.4: Create Folder Structure

**Assignee**: Dev 1
**Dependencies**: Task 0.3

Create the following structure with placeholder files:

```
/src
  /components
    /template-editor
      DocumentUploader.tsx      # Placeholder: export empty component
      EditorWrapper.tsx         # Placeholder: export empty component
      FieldConfigDialog.tsx     # Placeholder: export empty component
      FieldListPanel.tsx        # Placeholder: export empty component
      index.ts                  # Barrel export
    /form-filler
      TemplateSelector.tsx      # Placeholder: export empty component
      DynamicForm.tsx           # Placeholder: export empty component
      FormField.tsx             # Placeholder: export empty component
      index.ts                  # Barrel export
  /hooks
    useTemplateStorage.ts       # Placeholder: export empty hook
    index.ts                    # Barrel export
  /services
    documentGenerator.ts        # Placeholder: export empty functions
    index.ts                    # Barrel export
  /types
    template.types.ts           # Full types as defined above
    index.ts                    # Barrel export
  /pages
    TemplateEditorPage.tsx      # Placeholder with basic layout
    FormFillerPage.tsx          # Placeholder with basic layout
  /utils
    validation.ts               # Placeholder
    formatting.ts               # Placeholder
    index.ts                    # Barrel export
```

**Acceptance**: All files created, app compiles without errors.

---

## Phase 1 — Upload & Display DOCX

### Task 1.1: DocumentUploader Component

**Assignee**: Dev 2
**Dependencies**: Phase 0 complete

**File**: `/src/components/template-editor/DocumentUploader.tsx`

```typescript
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
 *
 * UI: Use PrimeReact FileUpload in advanced mode OR custom dropzone
 * =============================================================================
 */

import { ReactNode } from "react";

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
  // TODO: Implement validation
  // Check:
  // 1. file.name ends with .docx
  // 2. file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  throw new Error("Not implemented");
}

/**
 * Reads a File as ArrayBuffer.
 * @param file - File to read
 * @returns Promise resolving to ArrayBuffer
 */
export async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  // TODO: Implement using FileReader API
  throw new Error("Not implemented");
}

export function DocumentUploader(props: DocumentUploaderProps): JSX.Element {
  // TODO: Implement component
  //
  // IMPLEMENTATION NOTES:
  // 1. Use PrimeReact FileUpload with mode="advanced" and customUpload
  //    OR create custom drag & drop zone
  // 2. On file select/drop:
  //    a. Validate with isValidDocxFile()
  //    b. If invalid, call props.onError() with message
  //    c. If valid, read as ArrayBuffer and call props.onFileUpload()
  // 3. Show different UI when hasFile is true (e.g., "Replace file" text)
  // 4. Accept only .docx: accept=".docx"
  //
  throw new Error("Not implemented");
}
```

**Acceptance Criteria**:
- Drag & drop a .docx file → `onFileUpload` called with File and ArrayBuffer
- Drop a .pdf file → `onError` called with clear message
- Visual feedback on drag over

---

### Task 1.2: EditorWrapper Component (Basic)

**Assignee**: Dev 2
**Dependencies**: Task 1.1, Spike validated

**File**: `/src/components/template-editor/EditorWrapper.tsx`

```typescript
/**
 * =============================================================================
 * EDITOR WRAPPER
 * =============================================================================
 * Wrapper component for SuperDoc editor integration.
 *
 * PHASE 1 SCOPE: Display DOCX only (no template-builder yet)
 * PHASE 2 SCOPE: Add template-builder integration
 *
 * RESPONSIBILITIES:
 * - Initialize SuperDoc with document content
 * - Handle SuperDoc lifecycle (mount/unmount)
 * - Expose ref for parent to access SuperDoc instance
 * =============================================================================
 */

import { forwardRef, useImperativeHandle, useRef, useEffect } from "react";

export interface EditorWrapperProps {
  /**
   * DOCX file content as ArrayBuffer.
   * When this changes, the editor reloads with new content.
   */
  documentContent: ArrayBuffer | null;

  /**
   * Callback fired when SuperDoc is ready.
   */
  onReady?: () => void;

  /**
   * Callback fired when an error occurs in SuperDoc.
   */
  onError?: (error: Error) => void;
}

/**
 * Methods exposed via ref to parent components.
 */
export interface EditorWrapperRef {
  /**
   * Export the current document as DOCX ArrayBuffer.
   * @returns Promise resolving to the DOCX file as ArrayBuffer
   */
  exportDocument: () => Promise<ArrayBuffer>;

  /**
   * Get the raw SuperDoc instance (use sparingly).
   */
  getSuperDocInstance: () => unknown;
}

/**
 * EditorWrapper component with forwarded ref.
 *
 * IMPLEMENTATION NOTES:
 * 1. Create a container div with ref for SuperDoc to mount into
 * 2. In useEffect, initialize SuperDoc when documentContent changes
 * 3. Cleanup SuperDoc instance on unmount
 * 4. Expose exportDocument method via useImperativeHandle
 *
 * SUPERDOC INITIALIZATION (check actual API in docs):
 * ```
 * const superdoc = new SuperDoc({
 *   container: containerRef.current,
 *   document: documentContent,
 *   // ... other options
 * });
 * ```
 */
export const EditorWrapper = forwardRef<EditorWrapperRef, EditorWrapperProps>(
  function EditorWrapper(props, ref) {
    // TODO: Implement component
    throw new Error("Not implemented");
  }
);
```

**Acceptance Criteria**:
- Pass ArrayBuffer → DOCX renders correctly in browser
- Multiple pages display with proper pagination
- Export method returns valid DOCX

---

### Task 1.3: TemplateEditorPage (Basic Layout)

**Assignee**: Dev 2
**Dependencies**: Tasks 1.1, 1.2

**File**: `/src/pages/TemplateEditorPage.tsx`

```typescript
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
 *
 * STATE MANAGEMENT:
 * - documentContent: ArrayBuffer | null
 * - fields: TemplateField[]
 * - selectedField: TemplateField | null
 * - isDialogOpen: boolean
 * =============================================================================
 */

import { useState, useRef } from "react";
import { Toast } from "primereact/toast";
import type { TemplateField } from "../types";
import { DocumentUploader } from "../components/template-editor/DocumentUploader";
import { EditorWrapper, EditorWrapperRef } from "../components/template-editor/EditorWrapper";

export function TemplateEditorPage(): JSX.Element {
  // Document state
  const [documentContent, setDocumentContent] = useState<ArrayBuffer | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  // Fields state (populated in Phase 2)
  const [fields, setFields] = useState<TemplateField[]>([]);
  const [selectedField, setSelectedField] = useState<TemplateField | null>(null);
  const [isFieldDialogOpen, setIsFieldDialogOpen] = useState(false);

  // Refs
  const editorRef = useRef<EditorWrapperRef>(null);
  const toastRef = useRef<Toast>(null);

  /**
   * Handle successful file upload.
   * Stores both the File and ArrayBuffer for later use.
   */
  const handleFileUpload = (file: File, arrayBuffer: ArrayBuffer): void => {
    // TODO: Implement
    // 1. Set documentFile and documentContent state
    // 2. Reset fields array (new document = new fields)
    // 3. Show success toast
  };

  /**
   * Handle upload error.
   * Displays error message to user.
   */
  const handleUploadError = (error: string): void => {
    // TODO: Show error toast
  };

  // TODO: Implement render
  //
  // PHASE 1 RENDER:
  // - If no document: show DocumentUploader full-width
  // - If document loaded: show 2-column layout with EditorWrapper
  //   (FieldListPanel placeholder for now)
  //
  throw new Error("Not implemented");
}
```

**Acceptance Criteria**:
- Page loads without errors
- Upload zone visible when no document
- After upload, editor displays document
- Toast notifications work

---

## Phase 2 — Field Insertion

### Task 2.1: FieldConfigDialog Component

**Assignee**: Dev 3
**Dependencies**: Phase 1 complete

**File**: `/src/components/template-editor/FieldConfigDialog.tsx`

```typescript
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
}

/**
 * Generates a key from a label.
 * Transforms "Nom du salarié" → "nom_du_salarie"
 *
 * @param label - The human-readable label
 * @returns A valid key string
 */
export function generateKeyFromLabel(label: string): string {
  // TODO: Implement
  // 1. Lowercase
  // 2. Remove accents (normalize NFD + replace)
  // 3. Replace spaces and special chars with underscore
  // 4. Remove consecutive underscores
  // 5. Trim underscores from start/end
  throw new Error("Not implemented");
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
  // TODO: Implement validation rules:
  // 1. Not empty
  // 2. Only lowercase letters, numbers, underscore
  // 3. Must start with letter
  // 4. Not already in existingKeys (unless it's currentKey)
  throw new Error("Not implemented");
}

export function FieldConfigDialog(props: FieldConfigDialogProps): JSX.Element {
  // TODO: Implement component
  //
  // IMPLEMENTATION NOTES:
  // 1. Use PrimeReact Dialog component
  // 2. Form state: label, key, type, required
  // 3. Initialize form from props.field (edit mode) or empty (create mode)
  // 4. Auto-generate key when label changes (only in create mode)
  // 5. Validate before save:
  //    - Label not empty
  //    - Key valid (use validateKey())
  // 6. On save: construct TemplateField and call props.onSave()
  //
  // PRIMEREACT COMPONENTS:
  // - Dialog
  // - InputText (label, key)
  // - Dropdown (type selection)
  // - Checkbox (required)
  // - Button (Cancel, Save)
  //
  throw new Error("Not implemented");
}
```

---

### Task 2.2: FieldListPanel Component

**Assignee**: Dev 3
**Dependencies**: Task 2.1

**File**: `/src/components/template-editor/FieldListPanel.tsx`

```typescript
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
}

/**
 * Returns the appropriate icon class for a field type.
 * @param type - The field type
 * @returns PrimeIcons class name
 */
export function getFieldTypeIcon(type: FieldType): string {
  // TODO: Implement
  // text → "pi pi-align-left"
  // date → "pi pi-calendar"
  // number → "pi pi-hashtag"
  throw new Error("Not implemented");
}

/**
 * Returns a human-readable label for a field type.
 * @param type - The field type
 * @returns Display label in French
 */
export function getFieldTypeLabel(type: FieldType): string {
  // TODO: Implement
  // text → "Texte"
  // date → "Date"
  // number → "Nombre"
  throw new Error("Not implemented");
}

export function FieldListPanel(props: FieldListPanelProps): JSX.Element {
  // TODO: Implement component
  //
  // IMPLEMENTATION NOTES:
  // 1. Use PrimeReact DataView or custom list
  // 2. For each field, display:
  //    - Icon (based on type)
  //    - Label
  //    - Type badge
  //    - Required indicator (asterisk or badge)
  //    - Edit button (pencil icon)
  //    - Delete button (trash icon)
  // 3. Delete should show confirmation dialog (ConfirmDialog)
  // 4. Empty state: "Aucun champ configuré. Tapez {{ dans le document pour ajouter un champ."
  // 5. Header: "Champs ({count})"
  //
  throw new Error("Not implemented");
}
```

---

### Task 2.3: EditorWrapper — Template Builder Integration

**Assignee**: Dev 2
**Dependencies**: Tasks 2.1, 2.2, Spike validated

**File**: `/src/components/template-editor/EditorWrapper.tsx` (UPDATE)

```typescript
/**
 * =============================================================================
 * EDITOR WRAPPER — PHASE 2 UPDATE
 * =============================================================================
 * Add template-builder integration for field insertion.
 *
 * NEW RESPONSIBILITIES:
 * - Configure template-builder with SuperDoc
 * - Handle {{ trigger for field insertion
 * - Communicate field events to parent
 * =============================================================================
 */

// ADD to existing EditorWrapperProps:
export interface EditorWrapperProps {
  // ... existing props ...

  /**
   * Callback fired when user triggers field insertion (types {{).
   * Parent should open FieldConfigDialog.
   * @param position - Position info for where field will be inserted
   */
  onFieldInsertTrigger?: (position: FieldInsertPosition) => void;

  /**
   * Callback fired when a field is clicked/selected in the document.
   * @param fieldKey - The key of the selected field
   */
  onFieldSelect?: (fieldKey: string) => void;

  /**
   * Current fields configuration.
   * Used to sync template-builder with field definitions.
   */
  fields?: TemplateField[];
}

/**
 * Position information for field insertion.
 * Used to track where in the document the field will be placed.
 */
export interface FieldInsertPosition {
  // Structure depends on SuperDoc/template-builder API
  // TODO: Define based on actual API discovery during spike
}

// ADD to EditorWrapperRef:
export interface EditorWrapperRef {
  // ... existing methods ...

  /**
   * Insert a field at the pending position.
   * Called after user configures field in dialog.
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
}

/**
 * IMPLEMENTATION NOTES FOR PHASE 2:
 *
 * 1. Initialize template-builder alongside SuperDoc
 *    - Configure the {{ trigger
 *    - Set up event listeners
 *
 * 2. On {{ trigger:
 *    - Capture insertion position
 *    - Call props.onFieldInsertTrigger(position)
 *    - Wait for insertField() call from parent
 *
 * 3. insertField implementation:
 *    - Use template-builder API to insert placeholder
 *    - Placeholder format: {{field.key}} (verify with docxtemplater)
 *
 * 4. removeField implementation:
 *    - Find and remove placeholder from document
 *    - May need to track field positions
 *
 * 5. Sync with fields prop:
 *    - When fields change, ensure document reflects current state
 */
```

---

### Task 2.4: TemplateEditorPage — Field Management

**Assignee**: Dev 2 + Dev 3 (collaboration)
**Dependencies**: Tasks 2.1, 2.2, 2.3

**File**: `/src/pages/TemplateEditorPage.tsx` (UPDATE)

Add field management logic:

```typescript
/**
 * ADDITIONAL METHODS FOR TEMPLATEEDITORPAGE
 *
 * These handlers wire together the EditorWrapper, FieldConfigDialog,
 * and FieldListPanel components.
 */

// Add to component:

/**
 * Handle field insertion trigger from editor.
 * Opens the config dialog in "create" mode.
 */
const handleFieldInsertTrigger = (position: FieldInsertPosition): void => {
  // TODO:
  // 1. Store position for later use
  // 2. Set selectedField to null (create mode)
  // 3. Open dialog
};

/**
 * Handle field save from dialog.
 * Inserts new field or updates existing.
 */
const handleFieldSave = (field: TemplateField): void => {
  // TODO:
  // 1. If selectedField is null (create mode):
  //    a. Add field to fields array
  //    b. Call editorRef.current.insertField(field)
  // 2. If selectedField exists (edit mode):
  //    a. Update field in fields array
  //    b. Call editorRef.current.updateField(selectedField.key, field)
  // 3. Close dialog
  // 4. Show success toast
};

/**
 * Handle field edit request from panel.
 * Opens the config dialog in "edit" mode.
 */
const handleFieldEdit = (field: TemplateField): void => {
  // TODO:
  // 1. Set selectedField to the field
  // 2. Open dialog
};

/**
 * Handle field delete request from panel.
 * Removes field from document and state.
 */
const handleFieldDelete = (fieldKey: string): void => {
  // TODO:
  // 1. Remove from fields array
  // 2. Call editorRef.current.removeField(fieldKey)
  // 3. Show success toast
};
```

**Acceptance Criteria**:
- Type `{{` → dialog opens
- Configure field → field appears in document and sidebar
- Click edit → dialog opens pre-filled
- Click delete → confirmation → field removed from both
- All changes reflected immediately in UI

---

## Phase 3 — Schema Persistence

### Task 3.1: useTemplateStorage Hook

**Assignee**: Dev 1
**Dependencies**: Phase 2 complete

**File**: `/src/hooks/useTemplateStorage.ts`

```typescript
/**
 * =============================================================================
 * USE TEMPLATE STORAGE HOOK
 * =============================================================================
 * Custom hook for CRUD operations on template schemas in localStorage.
 *
 * STORAGE KEY: "poc-doc-template-schemas"
 * STORAGE FORMAT: JSON array of TemplateSchema objects
 *
 * IMPORTANT: This hook only stores the schema (field definitions),
 * NOT the DOCX file. The DOCX must be re-uploaded or kept in memory.
 * =============================================================================
 */

import type { TemplateSchema } from "../types";

/** localStorage key for schemas */
export const STORAGE_KEY = "poc-doc-template-schemas";

/**
 * Return type for the useTemplateStorage hook.
 */
export interface UseTemplateStorageReturn {
  /**
   * All saved schemas.
   * Automatically updated when storage changes.
   */
  schemas: TemplateSchema[];

  /**
   * Loading state (true during initial load).
   */
  isLoading: boolean;

  /**
   * Save a new schema or update existing one.
   * If schema.id already exists, it updates; otherwise creates new.
   * @param schema - Schema to save
   * @returns The saved schema (with updated timestamps)
   */
  saveSchema: (schema: TemplateSchema) => TemplateSchema;

  /**
   * Get a single schema by ID.
   * @param id - Schema ID to find
   * @returns The schema or null if not found
   */
  getSchema: (id: string) => TemplateSchema | null;

  /**
   * Delete a schema by ID.
   * @param id - Schema ID to delete
   * @returns true if deleted, false if not found
   */
  deleteSchema: (id: string) => boolean;

  /**
   * Clear all schemas from storage.
   * Use with caution - requires confirmation in UI.
   */
  clearAll: () => void;
}

/**
 * Custom hook for template schema persistence.
 *
 * IMPLEMENTATION NOTES:
 * 1. On mount, load schemas from localStorage
 * 2. Use useState for schemas array
 * 3. Each mutation (save/delete/clear) should:
 *    a. Update state
 *    b. Sync to localStorage
 * 4. Consider adding listener for storage events (multi-tab support)
 * 5. Handle JSON parse errors gracefully (corrupted data)
 */
export function useTemplateStorage(): UseTemplateStorageReturn {
  // TODO: Implement hook
  throw new Error("Not implemented");
}

/**
 * Helper: Generate a new schema object with ID and timestamps.
 * @param name - Template name
 * @param fields - Field definitions
 * @returns Complete TemplateSchema object
 */
export function createNewSchema(
  name: string,
  fields: TemplateField[]
): TemplateSchema {
  // TODO: Implement
  // 1. Generate UUID for id
  // 2. Set createdAt to current ISO date
  // 3. Return complete object
  throw new Error("Not implemented");
}
```

---

### Task 3.2: Save Schema Dialog

**Assignee**: Dev 1
**Dependencies**: Task 3.1

**File**: `/src/components/template-editor/SaveSchemaDialog.tsx`

```typescript
/**
 * =============================================================================
 * SAVE SCHEMA DIALOG
 * =============================================================================
 * Dialog for naming and saving a template schema.
 * Allows creating new schema or updating existing one.
 * =============================================================================
 */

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

export function SaveSchemaDialog(props: SaveSchemaDialogProps): JSX.Element {
  // TODO: Implement
  //
  // IMPLEMENTATION NOTES:
  // 1. Single InputText for template name
  // 2. Validation: name not empty, not duplicate (unless updating same)
  // 3. Show "Mettre à jour" vs "Créer" based on existingId
  // 4. Footer: Cancel + Save buttons
  //
  throw new Error("Not implemented");
}
```

---

### Task 3.3: TemplateEditorPage — Toolbar Actions

**Assignee**: Dev 1
**Dependencies**: Tasks 3.1, 3.2

**Add to TemplateEditorPage**:

```typescript
/**
 * TOOLBAR ACTIONS FOR TEMPLATEEDITORPAGE
 */

// State additions:
const [currentSchemaId, setCurrentSchemaId] = useState<string | null>(null);
const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);

// Hook:
const { schemas, saveSchema } = useTemplateStorage();

/**
 * Handle save schema action.
 * Opens dialog if new, or updates directly if existing.
 */
const handleSaveClick = (): void => {
  // TODO:
  // 1. Validate at least one field exists
  // 2. Open SaveSchemaDialog
};

/**
 * Handle save confirmation from dialog.
 */
const handleSaveConfirm = (name: string, isUpdate: boolean): void => {
  // TODO:
  // 1. Create or update TemplateSchema object
  // 2. Call saveSchema()
  // 3. Update currentSchemaId if new
  // 4. Close dialog
  // 5. Show success toast
};

/**
 * Handle export template DOCX action.
 * Downloads the document with placeholders.
 */
const handleExportTemplate = async (): Promise<void> => {
  // TODO:
  // 1. Call editorRef.current.exportDocument()
  // 2. Create blob from ArrayBuffer
  // 3. Download as "{name}_template.docx"
  // 4. Show success toast
};

/**
 * TOOLBAR RENDER:
 * - Button: "Sauvegarder le schéma" (disabled if no fields)
 * - Button: "Exporter le template" (disabled if no document)
 * - Button: "Nouveau" (reset to upload state)
 */
```

**Acceptance Criteria**:
- Click "Sauvegarder" → dialog opens → enter name → schema saved
- Close browser → reopen → schema persists
- Click "Exporter" → DOCX downloads with placeholders
- Placeholders match field keys exactly

---

## Phase 4 — Dynamic Form

### Task 4.1: TemplateSelector Component

**Assignee**: Dev 3
**Dependencies**: Phase 3 complete

**File**: `/src/components/form-filler/TemplateSelector.tsx`

```typescript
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
   * Optional: Currently selected values (for controlled mode).
   */
  selectedFile?: File | null;
  selectedSchema?: TemplateSchema | null;
}

export function TemplateSelector(props: TemplateSelectorProps): JSX.Element {
  // TODO: Implement
  //
  // IMPLEMENTATION NOTES:
  // 1. Step 1: DocumentUploader for DOCX (reuse from template-editor)
  // 2. Step 2: Dropdown to select schema (enabled after file upload)
  // 3. Show schema details preview (field count, field list)
  // 4. "Continuer" button enabled when both selected
  // 5. Warning message about matching DOCX with correct schema
  //
  // UI LAYOUT:
  // +------------------------------------------+
  // | Step 1: Upload template DOCX             |
  // | [  Drag & drop zone / File selected  ]   |
  // +------------------------------------------+
  // | Step 2: Select schema                    |
  // | [ Dropdown: schema list              v ] |
  // | Preview: 5 fields (text: 3, date: 1...) |
  // +------------------------------------------+
  // |                      [ Continuer ]       |
  // +------------------------------------------+
  //
  throw new Error("Not implemented");
}
```

---

### Task 4.2: FormField Component

**Assignee**: Dev 3
**Dependencies**: None (can start in parallel)

**File**: `/src/components/form-filler/FormField.tsx`

```typescript
/**
 * =============================================================================
 * FORM FIELD
 * =============================================================================
 * Renders a single form field based on its type.
 * Handles all input types: text, date, number.
 *
 * RESPONSIBILITIES:
 * - Render appropriate PrimeReact input component
 * - Display label with required indicator
 * - Show validation error if any
 * - Call onChange with properly typed value
 * =============================================================================
 */

import type { TemplateField } from "../../types";

export interface FormFieldProps {
  /**
   * Field configuration.
   */
  field: TemplateField;

  /**
   * Current value. Type depends on field.type:
   * - text: string
   * - date: Date | null
   * - number: number | null
   */
  value: string | number | Date | null;

  /**
   * Callback when value changes.
   * @param key - The field key
   * @param value - The new value
   */
  onChange: (key: string, value: string | number | Date | null) => void;

  /**
   * Validation error message to display.
   * If set, field shows error state.
   */
  error?: string;

  /**
   * Whether the field is disabled.
   */
  disabled?: boolean;
}

export function FormField(props: FormFieldProps): JSX.Element {
  // TODO: Implement
  //
  // IMPLEMENTATION NOTES:
  // 1. Render based on field.type:
  //    - "text": InputText
  //    - "date": Calendar (dateFormat="dd/mm/yy")
  //    - "number": InputNumber
  // 2. Label with asterisk if required
  // 3. Error message below input (PrimeReact Message or inline text)
  // 4. Use PrimeReact's invalid state for error styling
  //
  // EXAMPLE RENDER (text):
  // ```
  // <div className="field">
  //   <label htmlFor={field.key}>
  //     {field.label}
  //     {field.required && <span className="text-red-500">*</span>}
  //   </label>
  //   <InputText
  //     id={field.key}
  //     value={value as string}
  //     onChange={(e) => onChange(field.key, e.target.value)}
  //     className={error ? "p-invalid" : ""}
  //   />
  //   {error && <small className="p-error">{error}</small>}
  // </div>
  // ```
  //
  throw new Error("Not implemented");
}
```

---

### Task 4.3: DynamicForm Component

**Assignee**: Dev 3
**Dependencies**: Tasks 4.1, 4.2

**File**: `/src/components/form-filler/DynamicForm.tsx`

```typescript
/**
 * =============================================================================
 * DYNAMIC FORM
 * =============================================================================
 * Generates a complete form from a template schema.
 * Handles form state, validation, and submission.
 *
 * RESPONSIBILITIES:
 * - Render FormField for each field in schema
 * - Manage form data state
 * - Validate all fields on submit
 * - Provide form data to parent for document generation
 * =============================================================================
 */

import type { TemplateSchema, TemplateField, FormData, FormValidationResult } from "../../types";

export interface DynamicFormProps {
  /**
   * The template schema defining the fields.
   */
  schema: TemplateSchema;

  /**
   * Callback fired when form is submitted with valid data.
   * @param data - The form data, ready for document generation
   */
  onSubmit: (data: FormData) => void;

  /**
   * Whether the form is in a loading/processing state.
   * Disables inputs and submit button.
   */
  isProcessing?: boolean;

  /**
   * Optional initial values for the form.
   */
  initialValues?: FormData;
}

/**
 * Validate form data against schema requirements.
 * @param schema - The template schema
 * @param data - The form data to validate
 * @returns Validation result with all errors
 */
export function validateFormData(
  schema: TemplateSchema,
  data: FormData
): FormValidationResult {
  // TODO: Implement
  //
  // For each field in schema:
  // 1. If field.required and value is empty/null → error
  // 2. Type-specific validation:
  //    - number: check if valid number
  //    - date: check if valid Date
  // 3. Collect all errors
  // 4. Return { isValid: errors.length === 0, errors }
  //
  throw new Error("Not implemented");
}

/**
 * Get initial form data with default values.
 * @param schema - The template schema
 * @returns FormData with empty/default values for each field
 */
export function getInitialFormData(schema: TemplateSchema): FormData {
  // TODO: Implement
  // text → ""
  // number → null
  // date → null
  throw new Error("Not implemented");
}

export function DynamicForm(props: DynamicFormProps): JSX.Element {
  // TODO: Implement
  //
  // STATE:
  // - formData: FormData (initialized from schema or initialValues)
  // - errors: Record<string, string> (field key → error message)
  //
  // HANDLERS:
  // - handleFieldChange: update formData for a single field, clear its error
  // - handleSubmit: validate all → if valid call props.onSubmit, else show errors
  //
  // RENDER:
  // 1. Form header with schema name
  // 2. Map schema.fields → FormField components
  // 3. Submit button "Générer le document"
  // 4. Optionally group fields (all text, then dates, then numbers) - TBD
  //
  throw new Error("Not implemented");
}
```

---

### Task 4.4: FormFillerPage

**Assignee**: Dev 3
**Dependencies**: Tasks 4.1, 4.2, 4.3

**File**: `/src/pages/FormFillerPage.tsx`

```typescript
/**
 * =============================================================================
 * FORM FILLER PAGE
 * =============================================================================
 * Main page for filling and exporting documents.
 *
 * FLOW:
 * 1. User selects template (DOCX + schema)
 * 2. Dynamic form is generated
 * 3. User fills form
 * 4. User clicks export → document generated and downloaded
 *
 * LAYOUT:
 * +------------------------------------------+
 * |  Header: Title + Back to Editor          |
 * +------------------------------------------+
 * |  [TemplateSelector]  OR  [DynamicForm]   |
 * +------------------------------------------+
 * =============================================================================
 */

import { useState } from "react";
import type { TemplateSchema, FormData } from "../types";

export function FormFillerPage(): JSX.Element {
  // Selection state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedArrayBuffer, setSelectedArrayBuffer] = useState<ArrayBuffer | null>(null);
  const [selectedSchema, setSelectedSchema] = useState<TemplateSchema | null>(null);

  // Form state
  const [isProcessing, setIsProcessing] = useState(false);

  // Hook for schemas
  const { schemas } = useTemplateStorage();

  /**
   * Handle template selection completion.
   */
  const handleTemplateSelect = (
    file: File,
    arrayBuffer: ArrayBuffer,
    schema: TemplateSchema
  ): void => {
    // TODO: Store selections in state
  };

  /**
   * Handle form submission.
   * Generates and downloads the filled document.
   */
  const handleFormSubmit = async (data: FormData): Promise<void> => {
    // TODO:
    // 1. Set isProcessing true
    // 2. Call documentGenerator.generate(selectedArrayBuffer, data)
    // 3. Download the result
    // 4. Set isProcessing false
    // 5. Show success toast
    // 6. Optionally reset to selection screen
  };

  /**
   * Handle reset to selection screen.
   */
  const handleReset = (): void => {
    // TODO: Clear all state
  };

  // TODO: Implement render
  //
  // If no selection: render TemplateSelector
  // If selected: render DynamicForm with back/reset button
  //
  throw new Error("Not implemented");
}
```

**Acceptance Criteria**:
- Select template → form displays all fields correctly
- Text input for text fields
- Calendar for date fields
- Number input for number fields
- Required fields marked with asterisk
- Submit with empty required field → error shown
- Submit with valid data → proceeds to export

---

## Phase 5 — Document Generation

### Task 5.1: documentGenerator Service

**Assignee**: Dev 1
**Dependencies**: Phase 4 complete

**File**: `/src/services/documentGenerator.ts`

```typescript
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

import type { FormData, TemplateField, FieldType } from "../types";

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
 * @param dateFormat - Format string for dates
 * @returns Formatted string value for docxtemplater
 */
export function formatValueForDocument(
  value: string | number | Date | null,
  type: FieldType,
  dateFormat: string = "dd/MM/yyyy"
): string {
  // TODO: Implement
  //
  // text: return as-is (or empty string if null)
  // number: format with locale (French: 1 234,56) or return empty if null
  // date: format Date to string using dateFormat, or empty if null
  //
  // NOTE: Consider using date-fns or similar for date formatting
  //
  throw new Error("Not implemented");
}

/**
 * Prepare form data for docxtemplater.
 * Converts all values to strings in the expected format.
 *
 * @param formData - Raw form data
 * @param fields - Field definitions for type info
 * @param dateFormat - Date format string
 * @returns Object ready for docxtemplater render()
 */
export function prepareDataForTemplate(
  formData: FormData,
  fields: TemplateField[],
  dateFormat: string = "dd/MM/yyyy"
): Record<string, string> {
  // TODO: Implement
  //
  // 1. Create field type lookup: { [key]: type }
  // 2. For each entry in formData:
  //    - Get field type
  //    - Format value using formatValueForDocument
  //    - Add to result object
  // 3. Return formatted data
  //
  throw new Error("Not implemented");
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
  // TODO: Implement
  //
  // IMPLEMENTATION STEPS:
  // 1. Load template with PizZip
  //    ```
  //    const zip = new PizZip(templateBuffer);
  //    ```
  //
  // 2. Initialize docxtemplater
  //    ```
  //    const doc = new Docxtemplater(zip, {
  //      paragraphLoop: true,
  //      linebreaks: true,
  //    });
  //    ```
  //
  // 3. Prepare data
  //    ```
  //    const data = prepareDataForTemplate(formData, options.fields);
  //    ```
  //
  // 4. Render document
  //    ```
  //    doc.render(data);
  //    ```
  //
  // 5. Generate output
  //    ```
  //    const blob = doc.getZip().generate({
  //      type: "blob",
  //      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  //    });
  //    ```
  //
  // 6. Return result
  //    ```
  //    return {
  //      blob,
  //      filename: `${options.outputName}_rempli.docx`
  //    };
  //    ```
  //
  // ERROR HANDLING:
  // - Wrap in try/catch
  // - Log detailed error for debugging
  // - Throw user-friendly error message
  //
  throw new Error("Not implemented");
}

/**
 * Download a generated document.
 *
 * @param result - Generation result from generateDocument
 */
export function downloadDocument(result: GenerateResult): void {
  // TODO: Implement using file-saver
  //
  // ```
  // import { saveAs } from "file-saver";
  // saveAs(result.blob, result.filename);
  // ```
  //
  throw new Error("Not implemented");
}
```

---

### Task 5.2: Integration & Final Testing

**Assignee**: All devs
**Dependencies**: Task 5.1

**Test Scenarios**:

| # | Scenario | Steps | Expected |
|---|----------|-------|----------|
| 1 | Full flow - simple | Create template with 1 text field → save → fill → export | DOCX opens in Word with value |
| 2 | All field types | Create template with text + date + number → fill → export | All values correct format |
| 3 | Required validation | Create required field → try export empty → fill → export | Blocked until filled |
| 4 | Special characters | Field value with accents, quotes, newlines | Renders correctly in DOCX |
| 5 | Multiple fields | 10+ fields → fill all → export | All values in correct positions |
| 6 | Schema persistence | Save schema → close browser → reopen → load schema | Schema intact |
| 7 | Template re-upload | Use same DOCX template twice with different values | Both exports correct |

---

## Utility Functions

**File**: `/src/utils/validation.ts`

```typescript
/**
 * Check if a value is empty (null, undefined, empty string, whitespace only).
 */
export function isEmpty(value: unknown): boolean {
  // TODO: Implement
  throw new Error("Not implemented");
}

/**
 * Validate that a string contains only valid key characters.
 * Allowed: a-z, 0-9, underscore. Must start with letter.
 */
export function isValidKey(key: string): boolean {
  // TODO: Implement with regex
  throw new Error("Not implemented");
}
```

**File**: `/src/utils/formatting.ts`

```typescript
/**
 * Format a Date to string.
 * @param date - Date to format
 * @param format - Format string (e.g., "dd/MM/yyyy")
 * @returns Formatted date string
 */
export function formatDate(date: Date, format: string): string {
  // TODO: Implement (consider date-fns)
  throw new Error("Not implemented");
}

/**
 * Format a number with French locale.
 * @param value - Number to format
 * @param decimals - Number of decimal places
 * @returns Formatted number string (e.g., "1 234,56")
 */
export function formatNumber(value: number, decimals: number = 2): string {
  // TODO: Implement with Intl.NumberFormat
  throw new Error("Not implemented");
}
```

---

## Definition of Done

Each task is considered complete when:

1. **Code** is written and compiles without errors
2. **Types** are fully typed (no `any` except where unavoidable)
3. **Comments** are present for all exported functions/interfaces
4. **Edge cases** are handled (null, empty, error states)
5. **UI feedback** is provided for all user actions (loading, success, error)
6. **Manual testing** confirms the acceptance criteria

---

## Notes for Developers

1. **SuperDoc/template-builder API**: Documentation may be limited. Refer to spike results and update this plan if API differs from expectations.

2. **Placeholder format**: Verify that template-builder uses `{{key}}` format compatible with docxtemplater. If different, add a transformation layer.

3. **Error handling**: All async operations should have try/catch with user-friendly error messages via Toast.

4. **State management**: React useState is sufficient for this POC. No Redux/Zustand needed.

5. **Styling**: Use PrimeFlex utility classes. No custom CSS unless absolutely necessary.

6. **French UI**: All user-facing text should be in French as per the target audience.

---

**End of Technical Task Plan**
