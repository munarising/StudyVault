'use client'

import Link from 'next/link'
import { Download, Star, Bookmark, BookmarkCheck, FileText, ExternalLink } from 'lucide-react'
import { Resource } from '@/types'
import {
  cn,
  formatDownloadCount,
  formatRelativeTime,
  formatFileSize,
  CATEGORY_LABELS,
  CATEGORY_COLORS,
  getFileExtension,
  generateInitials,
} from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { useBookmarks } from '@/hooks/useResources'

interface BookCardProps {
  resource: Resource
  variant?: 'grid' | 'list'
}

export default function BookCard({ resource, variant = 'grid' }: BookCardProps) {
  const { user } = useAuth()
  const { bookmarkedIds, toggle } = useBookmarks(user?.id)
  const isBookmarked = bookmarkedIds.has(resource.id)

  const rating = resource.resource_ratings
  const uploader = resource.profiles

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!user) return
    await toggle(resource.id, user.id)
  }

  const ext = resource.file_type?.toUpperCase() ?? getFileExtension(resource.file_path)

  if (variant === 'list') {
    return (
      <Link
        href={`/book/${resource.id}`}
        className="group flex items-start gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-card-hover transition-all duration-200"
      >
        {/* File type badge */}
        <div className="shrink-0 w-12 h-16 rounded-lg bg-gradient-to-br from-brand-50 to-brand-100 dark:from-brand-950 dark:to-brand-900 flex flex-col items-center justify-center gap-0.5 border border-brand-200 dark:border-brand-800">
          <FileText size={16} className="text-brand-600 dark:text-brand-400" />
          <span className="text-[9px] font-bold text-brand-700 dark:text-brand-300">{ext}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className={cn('inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mb-1.5', CATEGORY_COLORS[resource.category])}>
                {CATEGORY_LABELS[resource.category]}
              </span>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm leading-tight truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                {resource.title}
              </h3>
              {resource.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                  {resource.description}
                </p>
              )}
            </div>
            {user && (
              <button
                onClick={handleBookmark}
                className={cn(
                  'shrink-0 p-1.5 rounded-lg transition-colors',
                  isBookmarked
                    ? 'text-brand-600 bg-brand-50 dark:text-brand-400 dark:bg-brand-950'
                    : 'text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:text-brand-400 dark:hover:bg-brand-950'
                )}
              >
                {isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 mt-2 text-xs text-slate-500 dark:text-slate-400">
            {resource.course_code && (
              <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                {resource.course_code}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Download size={11} />
              {formatDownloadCount(resource.download_count)}
            </span>
            {rating && rating.rating_count > 0 && (
              <span className="flex items-center gap-1">
                <Star size={11} className="text-amber-400 fill-amber-400" />
                {rating.avg_score}
              </span>
            )}
            <span>{formatRelativeTime(resource.created_at)}</span>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link
      href={`/book/${resource.id}`}
      className="group relative flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-card-hover transition-all duration-200 overflow-hidden"
    >
      {/* Card header / cover area */}
      <div className="relative h-36 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center">
        {resource.cover_url ? (
          <img
            src={resource.cover_url}
            alt={resource.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="h-14 w-11 bg-white dark:bg-slate-700 rounded-lg shadow-md flex flex-col items-center justify-center gap-1 border border-slate-200 dark:border-slate-600">
              <FileText size={20} className="text-brand-500" />
              <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400">{ext}</span>
            </div>
          </div>
        )}

        {/* Category badge */}
        <span className={cn(
          'absolute top-3 left-3 text-[10px] font-semibold px-2 py-0.5 rounded-full',
          CATEGORY_COLORS[resource.category]
        )}>
          {CATEGORY_LABELS[resource.category]}
        </span>

        {/* Bookmark button */}
        {user && (
          <button
            onClick={handleBookmark}
            className={cn(
              'absolute top-2.5 right-2.5 p-1.5 rounded-lg backdrop-blur-sm transition-all',
              isBookmarked
                ? 'text-brand-600 bg-white/90 dark:bg-slate-800/90'
                : 'text-slate-400 bg-white/70 dark:bg-slate-800/70 opacity-0 group-hover:opacity-100 hover:text-brand-600'
            )}
          >
            {isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
          </button>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-col flex-1 p-4">
        <h3 className="font-semibold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors mb-1">
          {resource.title}
        </h3>

        {resource.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
            {resource.description}
          </p>
        )}

        <div className="flex flex-wrap gap-1.5 mb-3">
          {resource.course_code && (
            <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded">
              {resource.course_code}
            </span>
          )}
          {resource.subject && (
            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded">
              {resource.subject}
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1">
              <Download size={11} />
              {formatDownloadCount(resource.download_count)}
            </span>
            {rating && rating.rating_count > 0 && (
              <span className="flex items-center gap-1">
                <Star size={11} className="text-amber-400 fill-amber-400" />
                {rating.avg_score}
                <span className="text-slate-300 dark:text-slate-600">({rating.rating_count})</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <div className="h-4 w-4 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-[8px] font-bold text-brand-600 dark:text-brand-400">
              {generateInitials(uploader?.full_name ?? uploader?.username)}
            </div>
            <span className="text-[10px] text-slate-400 truncate max-w-[70px]">
              {uploader?.full_name ?? uploader?.username ?? 'Anonymous'}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
