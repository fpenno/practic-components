import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Joins class names, skipping falsy ones, and lets later Tailwind utilities win over earlier ones they conflict with,
 * so a component's defaults give way to the classes its caller passes.
 *
 * @param inputs - Class names, arrays or objects of them, and falsy values to skip.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
