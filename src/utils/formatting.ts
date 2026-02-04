/**
 * =============================================================================
 * FORMATTING UTILITIES
 * =============================================================================
 */

/**
 * Format a Date to string.
 * @param date - Date to format
 * @param format - Format string (e.g., "dd/MM/yyyy")
 * @returns Formatted date string
 */
export function formatDate(date: Date, format: string = "dd/MM/yyyy"): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return format
    .replace("dd", day)
    .replace("MM", month)
    .replace("yyyy", String(year));
}

/**
 * Format a number with French locale.
 * @param value - Number to format
 * @param decimals - Number of decimal places
 * @returns Formatted number string (e.g., "1 234,56")
 */
export function formatNumber(value: number, decimals: number = 2): string {
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
