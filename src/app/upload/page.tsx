'use client'

import { useState, useEffect, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle, AlertCircle, Upload, Info } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { supabase, uploadFile } from '@/lib/supabaseClient'
import FileUploadZone from '@/components/FileUploadZone'
import { PageLoader } from '@/components/ui'
import { UploadFormData, ResourceCategory } from '@/types'
import { DEPARTMENTS, UNIVERSITIES, parseTags, isValidFileType, isValidFileSize, cn } from '@/lib/utils'

const EMPTY_FORM: UploadFormData = {
  title: '',
  description: '',
  category: 'notes',
  subject: '',
  course_code: '',
  department: '',
  university: '',
  tags: '',
}

const CATEGORIES: { value: ResourceCategory; label: string; description: string }[] = [
  { value: 'notes', label: 'Lecture Notes', description: 'Class notes, handouts' },
  { value: 'textbook', label: 'Textbook', description: 'Course textbooks' },
  { value: 'past_paper', label: 'Past Paper', description: 'Previous exam papers' },
  { value: 'summary', label: 'Summary', description: 'Study summaries, cheat sheets' },
]

export default function UploadPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  const [form, setForm] = useState<UploadFormData>(EMPTY_FORM)
  const [file, setFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | undefined>(undefined)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [uploadedId, setUploadedId] = useState<string | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login?redirect=/upload')
    }
  }, [user, authLoading, router])

  const update = (field: keyof UploadFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    if (!file) { setError('Please select a file to upload.'); return }
    if (!form.title.trim()) { setError('Please enter a title.'); return }
    if (!isValidFileType(file)) { setError('Only PDF and EPUB files are allowed.'); return }
    if (!isValidFileSize(file, 50)) { setError('File must be under 50 MB.'); return }

    setError(null)
    setSubmitting(true)
    setUploadProgress(0)

    try {
      // Simulate progress while uploading
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min((prev ?? 0) + 10, 85))
      }, 200)

      const filePath = await uploadFile(file, user.id)

      clearInterval(progressInterval)
      setUploadProgress(90)

      const ext = file.name.split('.').pop()?.toLowerCase()

      const { data, error: dbError } = await supabase
        .from('resources')
        .insert({
          title: form.title.trim(),
          description: form.description.trim() || null,
          file_path: filePath,
          file_size: file.size,
          file_type: (ext === 'epub' ? 'epub' : 'pdf') as 'pdf' | 'epub',
          category: form.category,
          subject: form.subject.trim() || null,
          course_code: form.course_code.trim().toUpperCase() || null,
          department: form.department || null,
          university: form.university || null,
          tags: parseTags(form.tags),
          uploader_id: user.id,
        })
        .select('id')
        .single()

      if (dbError) throw dbError

      setUploadProgress(100)
      setUploadedId(data.id)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
      setUploadProgress(undefined)
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading) return <PageLoader />
  if (!user) return null

  if (success && uploadedId) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 mb-4">
            <CheckCircle size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Resource uploaded!
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
            Your resource is now live and available for students to discover and download.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href={`/book/${uploadedId}`} className="btn-primary">
              View resource
            </Link>
            <button
              onClick={() => {
                setForm(EMPTY_FORM)
                setFile(null)
                setUploadProgress(undefined)
                setSuccess(false)
                setUploadedId(null)
              }}
              className="btn-secondary"
            >
              Upload another
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Upload a resource</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          Share your notes, textbooks, or past papers with fellow students.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8" noValidate>
        {/* Error */}
        {error && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 text-sm">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {/* Section 1: File */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-600 dark:text-brand-400 text-[10px] font-bold flex items-center justify-center">1</span>
            Upload file
          </h2>
          <FileUploadZone
            onFileSelect={setFile}
            selectedFile={file}
            onClear={() => { setFile(null); setUploadProgress(undefined) }}
            uploadProgress={uploadProgress}
            disabled={submitting}
          />
        </section>

        {/* Section 2: Details */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-600 dark:text-brand-400 text-[10px] font-bold flex items-center justify-center">2</span>
            Resource details
          </h2>

          {/* Title */}
          <div>
            <label htmlFor="title" className="form-label">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={form.title}
              onChange={update('title')}
              placeholder="e.g. MAT101 Calculus Lecture Notes — Semester 1"
              required
              disabled={submitting}
              className="form-input"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="form-label">
              Description
            </label>
            <textarea
              id="description"
              value={form.description}
              onChange={update('description')}
              placeholder="What does this resource cover? Any important context for students?"
              rows={3}
              disabled={submitting}
              className="form-input resize-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="form-label">
              Document type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CATEGORIES.map(({ value, label, description }) => (
                <label
                  key={value}
                  className={cn(
                    'flex flex-col gap-0.5 p-3 rounded-xl border cursor-pointer transition-colors',
                    form.category === value
                      ? 'border-brand-400 bg-brand-50 dark:border-brand-600 dark:bg-brand-950/40'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  )}
                >
                  <input
                    type="radio"
                    name="category"
                    value={value}
                    checked={form.category === value}
                    onChange={() => setForm(prev => ({ ...prev, category: value }))}
                    disabled={submitting}
                    className="sr-only"
                  />
                  <span className={cn(
                    'text-xs font-semibold',
                    form.category === value
                      ? 'text-brand-700 dark:text-brand-300'
                      : 'text-slate-700 dark:text-slate-300'
                  )}>
                    {label}
                  </span>
                  <span className="text-[10px] text-slate-400">{description}</span>
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3: Academic info */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <span className="h-5 w-5 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-600 dark:text-brand-400 text-[10px] font-bold flex items-center justify-center">3</span>
            Academic information
            <span className="text-xs font-normal text-slate-400 ml-1">(helps students find this resource)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Course code */}
            <div>
              <label htmlFor="course_code" className="form-label">Course code</label>
              <input
                id="course_code"
                type="text"
                value={form.course_code}
                onChange={update('course_code')}
                placeholder="e.g. MAT101, CS301"
                disabled={submitting}
                className="form-input font-mono"
              />
            </div>

            {/* Subject */}
            <div>
              <label htmlFor="subject" className="form-label">Subject</label>
              <input
                id="subject"
                type="text"
                value={form.subject}
                onChange={update('subject')}
                placeholder="e.g. Calculus, Corporate Law"
                disabled={submitting}
                className="form-input"
              />
            </div>

            {/* Department */}
            <div>
              <label htmlFor="department" className="form-label">Department</label>
              <select
                id="department"
                value={form.department}
                onChange={update('department')}
                disabled={submitting}
                className="form-input"
              >
                <option value="">Select department</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            {/* University */}
            <div>
              <label htmlFor="university" className="form-label">University</label>
              <select
                id="university"
                value={form.university}
                onChange={update('university')}
                disabled={submitting}
                className="form-input"
              >
                <option value="">Select university</option>
                {UNIVERSITIES.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label htmlFor="tags" className="form-label flex items-center gap-1.5">
              Tags
              <span className="text-xs text-slate-400 font-normal">(comma-separated, max 10)</span>
            </label>
            <input
              id="tags"
              type="text"
              value={form.tags}
              onChange={update('tags')}
              placeholder="e.g. derivatives, integration, limits"
              disabled={submitting}
              className="form-input"
            />
          </div>
        </section>

        {/* Guidelines */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <Info size={14} className="shrink-0 mt-0.5 text-slate-400" />
          <p>
            By uploading, you confirm this resource is your own work or that you have permission to share it.
            Do not upload copyrighted material you do not own. All uploads are subject to our{' '}
            <Link href="#" className="text-brand-600 dark:text-brand-400 hover:underline">community guidelines</Link>.
          </p>
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={submitting || !file || !form.title.trim()}
            className="btn-primary flex-1 sm:flex-none sm:px-8"
          >
            {submitting ? (
              <>
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <Upload size={16} />
                Publish resource
              </>
            )}
          </button>
          <Link href="/" className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  )
}
