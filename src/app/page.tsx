'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Grid, List, TrendingUp, Clock, BookOpen, Upload } from 'lucide-react'
import Link from 'next/link'
import SearchBar from '@/components/SearchBar'
import Sidebar from '@/components/Sidebar'
import BookCard from '@/components/BookCard'
import { PageLoader, EmptyState } from '@/components/ui'
import { useResources, useTrendingResources } from '@/hooks/useResources'
import { SearchFilters } from '@/types'
import { cn } from '@/lib/utils'

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  category: 'all',
  department: '',
  university: '',
  course_code: '',
}

function StatCard({ icon: Icon, value, label }: { icon: React.ElementType; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
      <div className="h-9 w-9 rounded-lg bg-brand-50 dark:bg-brand-950 flex items-center justify-center">
        <Icon size={17} className="text-brand-600 dark:text-brand-400" />
      </div>
      <div>
        <p className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  )
}

export default function HomePage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [filters, setFilters] = useState<SearchFilters>({
    ...DEFAULT_FILTERS,
    query: searchParams.get('q') ?? '',
  })
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [showFilters, setShowFilters] = useState(false)

  // Debounce search query
  const [debouncedFilters, setDebouncedFilters] = useState(filters)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedFilters(filters), 350)
    return () => clearTimeout(timer)
  }, [filters])

  const { resources, loading, total, page, totalPages, setPage } = useResources({
    filters: debouncedFilters,
    pageSize: 12,
  })

  const { resources: trending, loading: trendingLoading } = useTrendingResources(4)

  const updateFilters = useCallback((updates: Partial<SearchFilters>) => {
    setFilters(prev => ({ ...prev, ...updates }))
    setPage(0)
  }, [setPage])

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setPage(0)
  }, [setPage])

  const hasActiveFilters = filters.query || filters.category !== 'all' ||
    filters.department || filters.university || filters.course_code

  const isFiltered = Boolean(hasActiveFilters)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero section */}
      {!isFiltered && (
        <section className="mb-10">
          <div className="bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-800 rounded-3xl p-8 md:p-12 text-white relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-72 h-72 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/4 pointer-events-none" />

            <div className="relative z-10 max-w-2xl">
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-3">
                Your academic resources,<br />all in one place.
              </h1>
              <p className="text-brand-100 text-lg mb-8 leading-relaxed">
                Discover lecture notes, textbooks, and past papers shared by students at top South African universities.
              </p>

              <SearchBar
                value={filters.query}
                onChange={q => updateFilters({ query: q })}
                placeholder="Search by title, course code, or subject…"
                className="bg-white/10 border-white/20 backdrop-blur-sm text-white placeholder-white/60 max-w-xl hover:bg-white/15 focus-within:bg-white/15 focus-within:border-white/40"
              />

              <div className="flex flex-wrap gap-2 mt-4">
                {['MAT101', 'CS301', 'ECO202', 'LAW201'].map(code => (
                  <button
                    key={code}
                    onClick={() => updateFilters({ course_code: code })}
                    className="text-xs font-mono px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white/80 transition-colors border border-white/20"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            <StatCard icon={BookOpen} value={`${total}+`} label="Resources" />
            <StatCard icon={TrendingUp} value="4 types" label="Document types" />
            <StatCard icon={Upload} value="Open" label="Free uploads" />
            <StatCard icon={Clock} value="Live" label="Always updated" />
          </div>
        </section>
      )}

      {/* Trending section (only shown when not actively filtering) */}
      {!isFiltered && trending.length > 0 && (
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp size={17} className="text-brand-600" />
              <h2 className="text-base font-semibold text-slate-800 dark:text-white">Trending this week</h2>
            </div>
            <Link href="/?category=all" className="text-sm text-brand-600 dark:text-brand-400 hover:underline">
              See all →
            </Link>
          </div>
          {trendingLoading ? (
            <div className="flex justify-center py-10"><PageLoader /></div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {trending.map(resource => (
                <BookCard key={resource.id} resource={resource} variant="grid" />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main browse section */}
      <section>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar — desktop: sticky, mobile: hidden unless toggled */}
          <div className="hidden lg:block">
            <div className="sticky top-24">
              <Sidebar
                filters={filters}
                onFiltersChange={updateFilters}
                onClear={clearFilters}
              />
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2 flex-1">
                {/* Search bar (filtered mode) */}
                {isFiltered || filters.query ? (
                  <SearchBar
                    value={filters.query}
                    onChange={q => updateFilters({ query: q })}
                    className="flex-1 max-w-md"
                    loading={loading}
                  />
                ) : (
                  <div>
                    <h2 className="text-base font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                      <Clock size={16} className="text-slate-400" />
                      Recently Added
                    </h2>
                    {!loading && (
                      <p className="text-xs text-slate-500 mt-0.5">{total} resources available</p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Mobile filter toggle */}
                <button
                  onClick={() => setShowFilters(v => !v)}
                  className="lg:hidden btn-secondary px-3 py-2 text-xs"
                >
                  Filters
                </button>

                {/* View mode toggle */}
                <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={cn(
                      'p-2 transition-colors',
                      viewMode === 'grid'
                        ? 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 bg-white dark:bg-slate-900'
                    )}
                    aria-label="Grid view"
                  >
                    <Grid size={15} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={cn(
                      'p-2 transition-colors border-l border-slate-200 dark:border-slate-700',
                      viewMode === 'list'
                        ? 'bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400'
                        : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 bg-white dark:bg-slate-900'
                    )}
                    aria-label="List view"
                  >
                    <List size={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile filters panel */}
            {showFilters && (
              <div className="lg:hidden mb-4">
                <Sidebar
                  filters={filters}
                  onFiltersChange={updateFilters}
                  onClear={clearFilters}
                />
              </div>
            )}

            {/* Results */}
            {loading ? (
              <PageLoader />
            ) : resources.length === 0 ? (
              <EmptyState
                title={isFiltered ? 'No resources match your filters' : 'No resources yet'}
                description={
                  isFiltered
                    ? 'Try adjusting your search terms or filters to find what you need.'
                    : 'Be the first to upload study materials for your course!'
                }
                action={{ label: 'Upload a resource', href: '/upload' }}
              />
            ) : (
              <>
                <div
                  className={cn(
                    viewMode === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'
                      : 'flex flex-col gap-3'
                  )}
                >
                  {resources.map(resource => (
                    <BookCard key={resource.id} resource={resource} variant={viewMode} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <button
                      onClick={() => setPage(p => Math.max(0, p - 1))}
                      disabled={page === 0}
                      className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
                    >
                      ← Previous
                    </button>
                    <span className="text-sm text-slate-500 px-3">
                      Page {page + 1} of {totalPages}
                    </span>
                    <button
                      onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={page >= totalPages - 1}
                      className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
