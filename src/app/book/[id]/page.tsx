'use client'

import { useState } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  Download, Star, FileText, User, Calendar, BookOpen,
  Building, GraduationCap, Tag, ArrowLeft, Bookmark, BookmarkCheck,
  Share2, Eye, AlertCircle
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useResource, useRatings, useBookmarks } from '@/hooks/useResources'
import { supabase, getFileUrl } from '@/lib/supabaseClient'
import StarRating from '@/components/StarRating'
import { PageLoader } from '@/components/ui'
import {
  cn, formatDate, formatRelativeTime, formatFileSize,
  formatDownloadCount, CATEGORY_LABELS, CATEGORY_COLORS, generateInitials
} from '@/lib/utils'

interface PageProps {
  params: { id: string }
}

function ReviewCard({ rating }: { rating: { id: string; score: number; review: string | null; created_at: string; profiles?: { full_name?: string | null; username?: string | null } } }) {
  return (
    <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-brand-600 dark:text-brand-400 text-xs font-bold">
            {generateInitials(rating.profiles?.full_name ?? rating.profiles?.username)}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-white">
              {rating.profiles?.full_name ?? rating.profiles?.username ?? 'Anonymous'}
            </p>
            <p className="text-xs text-slate-400">{formatRelativeTime(rating.created_at)}</p>
          </div>
        </div>
        <StarRating value={rating.score} readonly size="sm" />
      </div>
      {rating.review && (
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
          {rating.review}
        </p>
      )}
    </div>
  )
}

export default function BookDetailPage({ params }: PageProps) {
  const { user } = useAuth()
  const { resource, loading, error, refetch } = useResource(params.id)
  const { ratings, loading: ratingsLoading } = useRatings(params.id)
  const { bookmarkedIds, toggle } = useBookmarks(user?.id)

  const [downloading, setDownloading] = useState(false)
  const [myRating, setMyRating] = useState(0)
  const [myReview, setMyReview] = useState('')
  const [ratingSubmitting, setRatingSubmitting] = useState(false)
  const [ratingError, setRatingError] = useState<string | null>(null)
  const [ratingSuccess, setRatingSuccess] = useState(false)
  const [shareLabel, setShareLabel] = useState('Share')

  if (loading) return <PageLoader />
  if (error || !resource) return notFound()

  const isBookmarked = bookmarkedIds.has(resource.id)
  const fileUrl = getFileUrl(resource.file_path)
  const uploaderName = resource.profiles?.full_name ?? resource.profiles?.username ?? 'Anonymous'
  const rating = resource.resource_ratings

  const existingUserRating = user
    ? ratings.find(r => {
        // We can't access user_id here from profiles join, so we skip that check client-side
        return false
      })
    : undefined

  const handleDownload = async () => {
    setDownloading(true)
    try {
      // Log the download
      await supabase.from('download_logs').insert({
        resource_id: resource.id,
        user_id: user?.id ?? null,
      })

      // Trigger browser download
      const link = document.createElement('a')
      link.href = fileUrl
      link.download = `${resource.title}.${resource.file_type ?? 'pdf'}`
      link.target = '_blank'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      // Optimistically update download count
      refetch()
    } catch (err) {
      console.error('Download failed:', err)
    } finally {
      setDownloading(false)
    }
  }

  const handleSubmitRating = async () => {
    if (!user) return
    if (myRating === 0) { setRatingError('Please select a star rating.'); return }
    setRatingError(null)
    setRatingSubmitting(true)

    const { error } = await supabase.from('ratings').upsert({
      resource_id: resource.id,
      user_id: user.id,
      score: myRating,
      review: myReview.trim() || null,
    }, { onConflict: 'resource_id,user_id' })

    if (error) {
      setRatingError(error.message)
    } else {
      setRatingSuccess(true)
      refetch()
    }
    setRatingSubmitting(false)
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareLabel('Copied!')
      setTimeout(() => setShareLabel('Share'), 2000)
    } catch {
      setShareLabel('Copy link')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Back nav */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-6 transition-colors"
      >
        <ArrowLeft size={15} />
        Back to browse
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Resource header */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-8">
            {/* Category + file type */}
            <div className="flex items-center gap-2 mb-4">
              <span className={cn('text-xs font-semibold px-2.5 py-1 rounded-full', CATEGORY_COLORS[resource.category])}>
                {CATEGORY_LABELS[resource.category]}
              </span>
              <span className="text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded uppercase">
                {resource.file_type ?? 'PDF'}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white leading-tight mb-3">
              {resource.title}
            </h1>

            {/* Rating summary */}
            {rating && rating.rating_count > 0 && (
              <div className="flex items-center gap-2 mb-4">
                <StarRating value={Math.round(rating.avg_score)} readonly size="md" />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {rating.avg_score}
                </span>
                <span className="text-sm text-slate-400">
                  ({rating.rating_count} {rating.rating_count === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}

            {/* Description */}
            {resource.description && (
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-6">
                {resource.description}
              </p>
            )}

            {/* Meta grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-5 border-y border-slate-100 dark:border-slate-800 mb-5">
              {resource.course_code && (
                <div className="flex items-start gap-2.5">
                  <BookOpen size={14} className="text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide font-medium mb-0.5">Course</p>
                    <p className="text-sm font-mono font-semibold text-slate-700 dark:text-slate-300">{resource.course_code}</p>
                  </div>
                </div>
              )}
              {resource.subject && (
                <div className="flex items-start gap-2.5">
                  <GraduationCap size={14} className="text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide font-medium mb-0.5">Subject</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{resource.subject}</p>
                  </div>
                </div>
              )}
              {resource.department && (
                <div className="flex items-start gap-2.5">
                  <Building size={14} className="text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide font-medium mb-0.5">Department</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{resource.department}</p>
                  </div>
                </div>
              )}
              {resource.university && (
                <div className="flex items-start gap-2.5">
                  <GraduationCap size={14} className="text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide font-medium mb-0.5">University</p>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{resource.university}</p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <Calendar size={14} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide font-medium mb-0.5">Uploaded</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{formatDate(resource.created_at)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Download size={14} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide font-medium mb-0.5">Downloads</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{formatDownloadCount(resource.download_count)}</p>
                </div>
              </div>
            </div>

            {/* Tags */}
            {resource.tags && resource.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {resource.tags.map(tag => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2.5 py-1 rounded-full"
                  >
                    <Tag size={10} />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Reviews section */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="text-base font-semibold text-slate-800 dark:text-white mb-5">
              Reviews {rating && rating.rating_count > 0 && `(${rating.rating_count})`}
            </h2>

            {/* Submit rating (only for signed-in users) */}
            {user && !ratingSuccess && (
              <div className="mb-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">Leave a review</p>
                <StarRating value={myRating} onChange={setMyRating} showLabel size="lg" />
                <textarea
                  value={myReview}
                  onChange={e => setMyReview(e.target.value)}
                  placeholder="Share your thoughts on this resource (optional)…"
                  rows={2}
                  className="form-input mt-3 resize-none text-sm"
                />
                {ratingError && (
                  <p className="text-xs text-red-500 flex items-center gap-1 mt-2">
                    <AlertCircle size={11} /> {ratingError}
                  </p>
                )}
                <button
                  onClick={handleSubmitRating}
                  disabled={ratingSubmitting || myRating === 0}
                  className="btn-primary mt-3 text-xs py-2"
                >
                  {ratingSubmitting ? 'Submitting…' : 'Submit review'}
                </button>
              </div>
            )}

            {ratingSuccess && (
              <div className="mb-4 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <Star size={14} className="fill-current" /> Review submitted — thank you!
              </div>
            )}

            {!user && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                <Link href="/auth/login" className="text-brand-600 dark:text-brand-400 hover:underline">Sign in</Link>{' '}
                to leave a review.
              </p>
            )}

            {/* Reviews list */}
            {ratingsLoading ? (
              <p className="text-sm text-slate-400">Loading reviews…</p>
            ) : ratings.length === 0 ? (
              <p className="text-sm text-slate-400">No reviews yet. Be the first!</p>
            ) : (
              <div className="space-y-3">
                {ratings.map(r => <ReviewCard key={r.id} rating={r as typeof r & { profiles?: { full_name?: string | null; username?: string | null } }} />)}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: actions + uploader */}
        <div className="space-y-4">
          {/* Download card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sticky top-24">
            {/* File preview icon */}
            <div className="flex items-center gap-3 mb-5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
              <div className="h-10 w-10 rounded-lg bg-brand-100 dark:bg-brand-900 flex items-center justify-center">
                <FileText size={18} className="text-brand-600 dark:text-brand-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{resource.title}</p>
                <p className="text-xs text-slate-400">
                  {resource.file_type?.toUpperCase() ?? 'PDF'} · {formatFileSize(resource.file_size)}
                </p>
              </div>
            </div>

            {/* Stats row */}
            <div className="flex items-center justify-around py-3 mb-5 border-y border-slate-100 dark:border-slate-800">
              <div className="text-center">
                <p className="text-lg font-bold text-slate-900 dark:text-white">{formatDownloadCount(resource.download_count)}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wide mt-0.5">Downloads</p>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
              <div className="text-center">
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  {rating && rating.rating_count > 0 ? rating.avg_score : '—'}
                </p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wide mt-0.5">Rating</p>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
              <div className="text-center">
                <p className="text-lg font-bold text-slate-900 dark:text-white">{resource.view_count}</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-wide mt-0.5">Views</p>
              </div>
            </div>

            {/* Download button */}
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="btn-primary w-full text-base py-3"
            >
              {downloading ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Preparing…
                </>
              ) : (
                <>
                  <Download size={17} />
                  Download {resource.file_type?.toUpperCase() ?? 'PDF'}
                </>
              )}
            </button>

            {/* Secondary actions */}
            <div className="flex gap-2 mt-3">
              {user && (
                <button
                  onClick={() => toggle(resource.id, user.id)}
                  className={cn(
                    'flex-1 btn-secondary py-2 text-sm gap-1.5',
                    isBookmarked && 'text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-800'
                  )}
                >
                  {isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                  {isBookmarked ? 'Saved' : 'Save'}
                </button>
              )}
              <button
                onClick={handleShare}
                className="flex-1 btn-secondary py-2 text-sm gap-1.5"
              >
                <Share2 size={15} />
                {shareLabel}
              </button>
            </div>
          </div>

          {/* Uploader card */}
          {resource.profiles && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-400 uppercase tracking-wide font-medium mb-3">Uploaded by</p>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-brand-600 dark:text-brand-400 font-bold text-sm">
                  {generateInitials(resource.profiles.full_name ?? resource.profiles.username)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {resource.profiles.full_name ?? resource.profiles.username ?? 'Anonymous'}
                  </p>
                  {resource.profiles.university && (
                    <p className="text-xs text-slate-400">{resource.profiles.university}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
