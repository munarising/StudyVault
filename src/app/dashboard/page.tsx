'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Upload, BookOpen, Download, Bookmark,
  Trash2, Edit, AlertCircle, BarChart3, User
} from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabaseClient'
import { Resource, Bookmark as BookmarkType } from '@/types'
import BookCard from '@/components/BookCard'
import { PageLoader, EmptyState, ErrorMessage } from '@/components/ui'
import {
  cn, formatRelativeTime, formatDownloadCount,
  CATEGORY_LABELS, CATEGORY_COLORS
} from '@/lib/utils'

type Tab = 'overview' | 'uploads' | 'bookmarks'

function StatBox({ icon: Icon, label, value, color }: {
  icon: React.ElementType
  label: string
  value: string | number
  color: string
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5">
      <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center mb-3', color)}>
        <Icon size={18} />
      </div>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
    </div>
  )
}

export default function DashboardPage() {
  const { user, profile, loading: authLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as Tab) ?? 'overview'
  const [activeTab, setActiveTab] = useState<Tab>(initialTab)

  const [uploads, setUploads] = useState<Resource[]>([])
  const [bookmarks, setBookmarks] = useState<(BookmarkType & { resources: Resource })[]>([])
  const [uploadsLoading, setUploadsLoading] = useState(true)
  const [bookmarksLoading, setBookmarksLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login')
    }
  }, [user, authLoading, router])

  useEffect(() => {
    if (!user) return
    setUploadsLoading(true)
    supabase
      .from('resources')
      .select(`*, resource_ratings(avg_score, rating_count)`)
      .eq('uploader_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setUploads((data ?? []) as Resource[])
        setUploadsLoading(false)
      })
  }, [user])

  useEffect(() => {
    if (!user) return
    setBookmarksLoading(true)
    supabase
      .from('bookmarks')
      .select(`*, resources(*, profiles(id, username, full_name), resource_ratings(avg_score, rating_count))`)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setBookmarks((data ?? []) as (BookmarkType & { resources: Resource })[])
        setBookmarksLoading(false)
      })
  }, [user])

  const handleDelete = async (resourceId: string) => {
    if (!confirm('Delete this resource? This cannot be undone.')) return
    setDeleteId(resourceId)
    const { error } = await supabase.from('resources').delete().eq('id', resourceId)
    if (error) {
      alert('Failed to delete: ' + error.message)
    } else {
      setUploads(prev => prev.filter(r => r.id !== resourceId))
    }
    setDeleteId(null)
  }

  const totalDownloads = uploads.reduce((sum, r) => sum + r.download_count, 0)

  if (authLoading) return <PageLoader />
  if (!user) return null

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'uploads', label: `My Uploads (${uploads.length})`, icon: Upload },
    { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})`, icon: Bookmark },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Profile header */}
      <div className="flex items-start gap-4 mb-8">
        <div className="h-16 w-16 rounded-2xl bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-brand-700 dark:text-brand-300 text-2xl font-bold shrink-0">
          {profile?.full_name?.charAt(0) ?? profile?.username?.charAt(0) ?? <User size={28} />}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {profile?.full_name ?? profile?.username ?? 'Your Dashboard'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            @{profile?.username ?? 'user'} · {profile?.university ?? 'No university set'}
          </p>
          <span className="inline-block mt-2 text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300 capitalize">
            {profile?.role ?? 'student'}
          </span>
        </div>
        <div className="ml-auto">
          <Link href="/upload" className="btn-primary">
            <Upload size={15} />
            Upload resource
          </Link>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800 mb-8">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeTab === id
                ? 'border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            )}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-fade-in">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatBox
              icon={Upload}
              label="Resources uploaded"
              value={uploads.length}
              color="bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-400"
            />
            <StatBox
              icon={Download}
              label="Total downloads"
              value={formatDownloadCount(totalDownloads)}
              color="bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400"
            />
            <StatBox
              icon={Bookmark}
              label="Bookmarked"
              value={bookmarks.length}
              color="bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400"
            />
            <StatBox
              icon={BookOpen}
              label="Most downloaded"
              value={uploads.length > 0 ? formatDownloadCount(Math.max(...uploads.map(r => r.download_count))) : 0}
              color="bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-400"
            />
          </div>

          {/* Recent uploads */}
          {!uploadsLoading && uploads.length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-4">Recent uploads</h2>
              <div className="space-y-3">
                {uploads.slice(0, 5).map(resource => (
                  <div
                    key={resource.id}
                    className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/book/${resource.id}`}
                        className="text-sm font-medium text-slate-800 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 truncate block"
                      >
                        {resource.title}
                      </Link>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full', CATEGORY_COLORS[resource.category])}>
                          {CATEGORY_LABELS[resource.category]}
                        </span>
                        <span className="text-xs text-slate-400">{formatRelativeTime(resource.created_at)}</span>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1 text-xs text-slate-500">
                      <Download size={12} />
                      {formatDownloadCount(resource.download_count)}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={`/book/${resource.id}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950 transition-colors"
                      >
                        <Edit size={14} />
                      </Link>
                      <button
                        onClick={() => handleDelete(resource.id)}
                        disabled={deleteId === resource.id}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {uploads.length > 5 && (
                <button
                  onClick={() => setActiveTab('uploads')}
                  className="mt-3 text-sm text-brand-600 dark:text-brand-400 hover:underline"
                >
                  View all {uploads.length} uploads →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Uploads tab */}
      {activeTab === 'uploads' && (
        <div className="animate-fade-in">
          {uploadsLoading ? (
            <PageLoader />
          ) : uploads.length === 0 ? (
            <EmptyState
              title="No uploads yet"
              description="Share your notes and resources with fellow students."
              action={{ label: 'Upload your first resource', href: '/upload' }}
            />
          ) : (
            <div className="space-y-3">
              {uploads.map(resource => (
                <div
                  key={resource.id}
                  className="flex items-start gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-200 dark:hover:border-brand-800 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/book/${resource.id}`}
                      className="text-sm font-semibold text-slate-800 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 block truncate"
                    >
                      {resource.title}
                    </Link>
                    {resource.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {resource.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2">
                      <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full', CATEGORY_COLORS[resource.category])}>
                        {CATEGORY_LABELS[resource.category]}
                      </span>
                      {resource.course_code && (
                        <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded">
                          {resource.course_code}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">{formatRelativeTime(resource.created_at)}</span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Download size={11} />
                        {formatDownloadCount(resource.download_count)} downloads
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 mt-0.5">
                    <Link
                      href={`/book/${resource.id}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
                      title="View resource"
                    >
                      <BookOpen size={15} />
                    </Link>
                    <button
                      onClick={() => handleDelete(resource.id)}
                      disabled={deleteId === resource.id}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-40"
                      title="Delete resource"
                    >
                      {deleteId === resource.id ? (
                        <div className="h-3.5 w-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bookmarks tab */}
      {activeTab === 'bookmarks' && (
        <div className="animate-fade-in">
          {bookmarksLoading ? (
            <PageLoader />
          ) : bookmarks.length === 0 ? (
            <EmptyState
              title="No bookmarks yet"
              description="Save resources you find useful — they'll appear here."
              action={{ label: 'Browse resources', href: '/' }}
              icon={<Bookmark size={24} className="text-slate-400" />}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookmarks.map(b =>
                b.resources ? (
                  <BookCard key={b.id} resource={b.resources} variant="grid" />
                ) : null
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
