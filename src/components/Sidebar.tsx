'use client'

import { useState } from 'react'
import { Filter, X, ChevronDown, ChevronUp } from 'lucide-react'
import { SearchFilters, ResourceCategory } from '@/types'
import { DEPARTMENTS, UNIVERSITIES, cn } from '@/lib/utils'

interface SidebarProps {
  filters: SearchFilters
  onFiltersChange: (filters: Partial<SearchFilters>) => void
  onClear: () => void
  className?: string
}

const CATEGORIES: { value: ResourceCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'notes', label: 'Lecture Notes' },
  { value: 'textbook', label: 'Textbooks' },
  { value: 'past_paper', label: 'Past Papers' },
  { value: 'summary', label: 'Summaries' },
]

interface FilterSectionProps {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}

function FilterSection({ title, children, defaultOpen = true }: FilterSectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-4 last:border-0 last:mb-0">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center justify-between w-full text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 hover:text-slate-900 dark:hover:text-white transition-colors"
      >
        {title}
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && <div className="space-y-1">{children}</div>}
    </div>
  )
}

export default function Sidebar({ filters, onFiltersChange, onClear, className }: SidebarProps) {
  const hasActiveFilters =
    filters.category !== 'all' ||
    filters.department !== '' ||
    filters.university !== '' ||
    filters.course_code !== ''

  return (
    <aside
      className={cn(
        'w-full lg:w-64 shrink-0',
        className
      )}
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-800 dark:text-white">Filters</h2>
          </div>
          {hasActiveFilters && (
            <button
              onClick={onClear}
              className="flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 hover:underline"
            >
              <X size={12} />
              Clear all
            </button>
          )}
        </div>

        {/* Category */}
        <FilterSection title="Document Type">
          {CATEGORIES.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => onFiltersChange({ category: value })}
              className={cn(
                'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                filters.category === value
                  ? 'bg-brand-50 text-brand-700 font-medium dark:bg-brand-950/60 dark:text-brand-300'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'
              )}
            >
              {label}
            </button>
          ))}
        </FilterSection>

        {/* Department */}
        <FilterSection title="Department">
          <select
            value={filters.department}
            onChange={e => onFiltersChange({ department: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </FilterSection>

        {/* University */}
        <FilterSection title="University">
          <select
            value={filters.university}
            onChange={e => onFiltersChange({ university: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="">All Universities</option>
            {UNIVERSITIES.map(uni => (
              <option key={uni} value={uni}>{uni}</option>
            ))}
          </select>
        </FilterSection>

        {/* Course Code */}
        <FilterSection title="Course Code" defaultOpen={false}>
          <input
            type="text"
            placeholder="e.g. MAT101, CS301"
            value={filters.course_code}
            onChange={e => onFiltersChange({ course_code: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </FilterSection>
      </div>
    </aside>
  )
}
