'use client'

import { useState, useRef, useCallback } from 'react'
import { Search, X, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  autoFocus?: boolean
  loading?: boolean
}

export default function SearchBar({
  value,
  onChange,
  placeholder = 'Search by title, course code, subject...',
  className,
  autoFocus = false,
  loading = false,
}: SearchBarProps) {
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleClear = useCallback(() => {
    onChange('')
    inputRef.current?.focus()
  }, [onChange])

  return (
    <div
      className={cn(
        'relative flex items-center rounded-xl border bg-white dark:bg-slate-900 transition-all duration-200',
        focused
          ? 'border-brand-400 dark:border-brand-600 shadow-glow ring-1 ring-brand-400/20'
          : 'border-slate-200 dark:border-slate-700 shadow-card hover:border-slate-300 dark:hover:border-slate-600',
        className
      )}
    >
      {/* Search icon */}
      <div className="pl-4 pr-2 flex items-center pointer-events-none">
        {loading ? (
          <Loader2 size={17} className="text-brand-500 animate-spin" />
        ) : (
          <Search
            size={17}
            className={cn(
              'transition-colors',
              focused ? 'text-brand-500' : 'text-slate-400'
            )}
          />
        )}
      </div>

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="flex-1 py-3 pr-2 text-sm bg-transparent text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
      />

      {/* Clear button */}
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="pr-3 pl-1 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          aria-label="Clear search"
        >
          <X size={15} />
        </button>
      )}
    </div>
  )
}
