'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, X, CheckCircle, AlertCircle } from 'lucide-react'
import { cn, formatFileSize, isValidFileType, isValidFileSize } from '@/lib/utils'

interface FileUploadZoneProps {
  onFileSelect: (file: File) => void
  selectedFile: File | null
  onClear: () => void
  uploadProgress?: number
  disabled?: boolean
}

export default function FileUploadZone({
  onFileSelect,
  selectedFile,
  onClear,
  uploadProgress,
  disabled = false,
}: FileUploadZoneProps) {
  const [error, setError] = useState<string | null>(null)

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: { file: File; errors: { code: string; message: string }[] }[]) => {
      setError(null)

      if (rejectedFiles.length > 0) {
        setError('Invalid file. Please upload a PDF or EPUB under 50 MB.')
        return
      }

      const file = acceptedFiles[0]
      if (!file) return

      if (!isValidFileType(file)) {
        setError('Only PDF and EPUB files are supported.')
        return
      }

      if (!isValidFileSize(file, 50)) {
        setError('File size must be under 50 MB.')
        return
      }

      onFileSelect(file)
    },
    [onFileSelect]
  )

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/epub+zip': ['.epub'],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
    disabled,
  })

  const isUploading = uploadProgress !== undefined && uploadProgress > 0 && uploadProgress < 100
  const isComplete = uploadProgress === 100

  if (selectedFile) {
    return (
      <div className="relative rounded-xl border-2 border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/30 p-5">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-brand-100 dark:bg-brand-900 flex items-center justify-center shrink-0">
            <File size={18} className="text-brand-600 dark:text-brand-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">
              {selectedFile.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatFileSize(selectedFile.size)}
              {' · '}
              {selectedFile.name.endsWith('.pdf') ? 'PDF Document' : 'EPUB eBook'}
            </p>

            {/* Progress bar */}
            {isUploading && (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Uploading…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-500 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {isComplete && (
              <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle size={13} />
                Upload complete
              </div>
            )}
          </div>

          {!isUploading && !isComplete && (
            <button
              type="button"
              onClick={onClear}
              disabled={disabled}
              className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div
        {...getRootProps()}
        className={cn(
          'relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition-all duration-200',
          isDragActive && !isDragReject
            ? 'border-brand-400 bg-brand-50 dark:border-brand-600 dark:bg-brand-950/30'
            : isDragReject
            ? 'border-red-400 bg-red-50 dark:border-red-800 dark:bg-red-950/20'
            : 'border-slate-300 dark:border-slate-700 hover:border-brand-300 hover:bg-brand-50/50 dark:hover:border-brand-700 dark:hover:bg-brand-950/20',
          disabled && 'opacity-50 pointer-events-none'
        )}
      >
        <input {...getInputProps()} />

        <div
          className={cn(
            'h-12 w-12 rounded-xl flex items-center justify-center transition-colors',
            isDragActive && !isDragReject
              ? 'bg-brand-100 dark:bg-brand-900'
              : 'bg-slate-100 dark:bg-slate-800'
          )}
        >
          <Upload
            size={22}
            className={cn(
              'transition-colors',
              isDragActive && !isDragReject
                ? 'text-brand-600 dark:text-brand-400'
                : 'text-slate-400'
            )}
          />
        </div>

        {isDragActive ? (
          <div>
            <p className="text-sm font-semibold text-brand-600 dark:text-brand-400">
              {isDragReject ? 'File type not supported' : 'Drop to upload'}
            </p>
          </div>
        ) : (
          <div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Drag & drop your file here
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              or{' '}
              <span className="text-brand-600 dark:text-brand-400 hover:underline">
                browse to choose a file
              </span>
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
              PDF · EPUB · Max 50 MB
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 mt-2 text-xs text-red-600 dark:text-red-400">
          <AlertCircle size={13} />
          {error}
        </div>
      )}
    </div>
  )
}
