import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a category string like `energy_transition` into `energy transition`.
 * Returns a sensible fallback if input is missing.
 */
export function formatCategory(category?: string) {
  if (!category) return "Unknown"
  return category.replace(/_/g, " ")
}
