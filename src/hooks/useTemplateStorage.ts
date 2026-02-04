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

import { useState, useEffect, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import type { TemplateSchema, TemplateField } from "../types";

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
 * Helper: Generate a new schema object with ID and timestamps.
 * @param name - Template name
 * @param fields - Field definitions
 * @returns Complete TemplateSchema object
 */
export function createNewSchema(
  name: string,
  fields: TemplateField[]
): TemplateSchema {
  return {
    id: uuidv4(),
    name,
    fields,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Load schemas from localStorage.
 */
function loadSchemasFromStorage(): TemplateSchema[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return [];
    }
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      console.warn("Invalid schema data in localStorage, resetting");
      return [];
    }
    return parsed;
  } catch (error) {
    console.error("Error loading schemas from localStorage:", error);
    return [];
  }
}

/**
 * Save schemas to localStorage.
 */
function saveSchemasToStorage(schemas: TemplateSchema[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(schemas));
  } catch (error) {
    console.error("Error saving schemas to localStorage:", error);
  }
}

/**
 * Custom hook for template schema persistence.
 */
export function useTemplateStorage(): UseTemplateStorageReturn {
  const [schemas, setSchemas] = useState<TemplateSchema[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load schemas on mount
  useEffect(() => {
    const loaded = loadSchemasFromStorage();
    setSchemas(loaded);
    setIsLoading(false);
  }, []);

  // Listen for storage events (multi-tab support)
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        const loaded = loadSchemasFromStorage();
        setSchemas(loaded);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const saveSchema = useCallback((schema: TemplateSchema): TemplateSchema => {
    const now = new Date().toISOString();
    let updatedSchema: TemplateSchema;

    setSchemas((currentSchemas) => {
      const existingIndex = currentSchemas.findIndex((s) => s.id === schema.id);

      if (existingIndex >= 0) {
        // Update existing
        updatedSchema = {
          ...schema,
          updatedAt: now,
        };
        const newSchemas = [...currentSchemas];
        newSchemas[existingIndex] = updatedSchema;
        saveSchemasToStorage(newSchemas);
        return newSchemas;
      } else {
        // Create new
        updatedSchema = {
          ...schema,
          id: schema.id || uuidv4(),
          createdAt: schema.createdAt || now,
        };
        const newSchemas = [...currentSchemas, updatedSchema];
        saveSchemasToStorage(newSchemas);
        return newSchemas;
      }
    });

    return updatedSchema!;
  }, []);

  const getSchema = useCallback(
    (id: string): TemplateSchema | null => {
      return schemas.find((s) => s.id === id) || null;
    },
    [schemas]
  );

  const deleteSchema = useCallback((id: string): boolean => {
    let deleted = false;
    setSchemas((currentSchemas) => {
      const index = currentSchemas.findIndex((s) => s.id === id);
      if (index >= 0) {
        const newSchemas = currentSchemas.filter((s) => s.id !== id);
        saveSchemasToStorage(newSchemas);
        deleted = true;
        return newSchemas;
      }
      return currentSchemas;
    });
    return deleted;
  }, []);

  const clearAll = useCallback(() => {
    setSchemas([]);
    saveSchemasToStorage([]);
  }, []);

  return {
    schemas,
    isLoading,
    saveSchema,
    getSchema,
    deleteSchema,
    clearAll,
  };
}
