import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { Resource, SearchFilters, Rating } from '@/types'

// ─────────────────────────────────────────────────────────────
// useResources — paginated list with filters
// ─────────────────────────────────────────────────────────────

interface UseResourcesOptions {
  filters?: Partial<SearchFilters>
  pageSize?: number
  initialPage?: number
}

export function useResources({
  filters = {},
  pageSize = 12,
  initialPage = 0,
}: UseResourcesOptions = {}) {
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(initialPage)

  const fetchResources = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('resources')
        .select(
          `*, profiles(id, username, full_name, avatar_url), resource_ratings(avg_score, rating_count)`,
          { count: 'exact' }
        )
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1)

      if (filters.category && filters.category !== 'all') {
        query = query.eq('category', filters.category)
      }
      if (filters.department) {
        query = query.ilike('department', `%${filters.department}%`)
      }
      if (filters.university) {
        query = query.ilike('university', `%${filters.university}%`)
      }
      if (filters.course_code) {
        query = query.ilike('course_code', `%${filters.course_code}%`)
      }
      if (filters.query) {
        query = query.or(
          `title.ilike.%${filters.query}%,description.ilike.%${filters.query}%,course_code.ilike.%${filters.query}%,subject.ilike.%${filters.query}%`
        )
      }

      const { data, error: fetchError, count } = await query

      if (fetchError) throw fetchError

      setResources(data as Resource[])
      setTotal(count ?? 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load resources')
    } finally {
      setLoading(false)
    }
  }, [filters.category, filters.department, filters.university, filters.course_code, filters.query, page, pageSize])

  useEffect(() => {
    fetchResources()
  }, [fetchResources])

  const totalPages = Math.ceil(total / pageSize)

  return {
    resources,
    loading,
    error,
    total,
    page,
    totalPages,
    setPage,
    refetch: fetchResources,
  }
}

// ─────────────────────────────────────────────────────────────
// useResource — single resource detail
// ─────────────────────────────────────────────────────────────

export function useResource(id: string) {
  const [resource, setResource] = useState<Resource | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchResource = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('resources')
      .select(`*, profiles(id, username, full_name, avatar_url, university), resource_ratings(avg_score, rating_count)`)
      .eq('id', id)
      .eq('is_approved', true)
      .single()

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setResource(data as Resource)
      // Increment view count (fire and forget)
      supabase.rpc('increment_view_count' as never, { resource_id: id }).then(() => {})
    }

    setLoading(false)
  }, [id])

  useEffect(() => {
    fetchResource()
  }, [fetchResource])

  return { resource, loading, error, refetch: fetchResource }
}

// ─────────────────────────────────────────────────────────────
// useRatings — ratings for a single resource
// ─────────────────────────────────────────────────────────────

export function useRatings(resourceId: string) {
  const [ratings, setRatings] = useState<Rating[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!resourceId) return

    supabase
      .from('ratings')
      .select(`*, profiles(id, username, full_name, avatar_url)`)
      .eq('resource_id', resourceId)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setRatings((data ?? []) as Rating[])
        setLoading(false)
      })
  }, [resourceId])

  return { ratings, loading }
}

// ─────────────────────────────────────────────────────────────
// useTrendingResources — top downloaded this week
// ─────────────────────────────────────────────────────────────

export function useTrendingResources(limit = 6) {
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('resources')
      .select(`*, profiles(id, username, full_name), resource_ratings(avg_score, rating_count)`)
      .eq('is_approved', true)
      .order('download_count', { ascending: false })
      .limit(limit)
      .then(({ data }) => {
        setResources((data ?? []) as Resource[])
        setLoading(false)
      })
  }, [limit])

  return { resources, loading }
}

// ─────────────────────────────────────────────────────────────
// useBookmarks
// ─────────────────────────────────────────────────────────────

export function useBookmarks(userId: string | undefined) {
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) {
      setLoading(false)
      return
    }

    supabase
      .from('bookmarks')
      .select('resource_id')
      .eq('user_id', userId)
      .then(({ data }) => {
        setBookmarkedIds(new Set(data?.map(b => b.resource_id) ?? []))
        setLoading(false)
      })
  }, [userId])

  const toggle = async (resourceId: string, currentUserId: string) => {
    if (bookmarkedIds.has(resourceId)) {
      await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', currentUserId)
        .eq('resource_id', resourceId)
      setBookmarkedIds(prev => {
        const next = new Set(prev)
        next.delete(resourceId)
        return next
      })
    } else {
      await supabase
        .from('bookmarks')
        .insert({ user_id: currentUserId, resource_id: resourceId })
      setBookmarkedIds(prev => new Set(prev).add(resourceId))
    }
  }

  return { bookmarkedIds, loading, toggle }
}
