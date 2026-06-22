import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ResourceCategory } from '@/types'

// ─────────────────────────────────────────────────────────────
// Tailwind utility
// ─────────────────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─────────────────────────────────────────────────────────────
// Formatting helpers
// ─────────────────────────────────────────────────────────────

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes) return 'Unknown size'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`
  return `${(bytes / 1073741824).toFixed(1)} GB`
}

export function formatDownloadCount(count: number): string {
  if (count < 1000) return count.toString()
  if (count < 1000000) return `${(count / 1000).toFixed(1)}k`
  return `${(count / 1000000).toFixed(1)}M`
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)
  const diffWeeks = Math.floor(diffDays / 7)
  const diffMonths = Math.floor(diffDays / 30)

  if (diffSecs < 60) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  if (diffWeeks < 4) return `${diffWeeks}w ago`
  if (diffMonths < 12) return `${diffMonths}mo ago`
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// ─────────────────────────────────────────────────────────────
// Category helpers
// ─────────────────────────────────────────────────────────────

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  notes: 'Lecture Notes',
  textbook: 'Textbook',
  past_paper: 'Past Paper',
  summary: 'Summary',
}

export const CATEGORY_COLORS: Record<ResourceCategory, string> = {
  notes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  textbook: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  past_paper: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  summary: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
}

export const DEPARTMENTS = [
  'Science & Engineering',
  'Commerce & Business',
  'Humanities & Social Sciences',
  'Law',
  'Medicine & Health Sciences',
  'Education',
  'Information Technology',
  'Mathematics & Statistics',
  'Arts & Design',
  'Agriculture',
  'Other',
]

export const UNIVERSITIES = [
  'University of Cape Town',
  'University of the Witwatersrand',
  'Stellenbosch University',
  'University of Pretoria',
  'Rhodes University',
  'University of KwaZulu-Natal',
  'University of Johannesburg',
  'North-West University',
  'University of the Free State',
  'Nelson Mandela University',
  'Other',
]

// ─────────────────────────────────────────────────────────────
// Validation helpers
// ─────────────────────────────────────────────────────────────

export function isValidFileType(file: File): boolean {
  const allowedTypes = ['application/pdf', 'application/epub+zip']
  return allowedTypes.includes(file.type) || 
    file.name.endsWith('.pdf') || 
    file.name.endsWith('.epub')
}

export function isValidFileSize(file: File, maxMB = 50): boolean {
  return file.size <= maxMB * 1024 * 1024
}

export function getFileExtension(filePath: string): string {
  return filePath.split('.').pop()?.toUpperCase() ?? 'FILE'
}

export function parseTags(tagsString: string): string[] {
  return tagsString
    .split(',')
    .map(t => t.trim().toLowerCase())
    .filter(t => t.length > 0)
    .slice(0, 10) // max 10 tags
}

export function generateInitials(name: string | null | undefined): string {
  if (!name) return '?'
  return name
    .split(' ')
    .map(word => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}
