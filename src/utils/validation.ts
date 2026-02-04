/**
 * =============================================================================
 * VALIDATION UTILITIES
 * =============================================================================
 */

/**
 * Check if a value is empty (null, undefined, empty string, whitespace only).
 */
export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value === "string") {
    return value.trim() === "";
  }
  return false;
}

/**
 * Validate that a string contains only valid key characters.
 * Allowed: a-z, 0-9, underscore. Must start with letter.
 */
export function isValidKey(key: string): boolean {
  if (!key || key.length === 0) {
    return false;
  }
  const regex = /^[a-z][a-z0-9_]*$/;
  return regex.test(key);
}
