'use client'

import { useCallback, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'

interface DroppedFile {
  file: File
  id: string
}

interface DropZoneProps {
  onFilesChange: (files: File[]) => void
  maxFiles?: number
  className?: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function DropZone({ onFilesChange, maxFiles = 200, className }: DropZoneProps) {
  const [files, setFiles] = useState<DroppedFile[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const valid = Array.from(incoming).filter(
        (f) => f.type === 'application/pdf' || f.name.endsWith('.docx'),
      )
      setFiles((prev) => {
        const merged = [
          ...prev,
          ...valid.map((f) => ({ file: f, id: `${f.name}-${f.size}-${Date.now()}` })),
        ].slice(0, maxFiles)
        onFilesChange(merged.map((d) => d.file))
        return merged
      })
    },
    [maxFiles, onFilesChange],
  )

  const removeFile = (id: string) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== id)
      onFilesChange(next.map((d) => d.file))
      return next
    })
  }

  const clearAll = () => {
    setFiles([])
    onFilesChange([])
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const nearLimit = files.length >= maxFiles - 20

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex flex-col items-center justify-center gap-3',
          'min-h-[180px] rounded-card border-2 border-dashed cursor-pointer',
          'transition-colors duration-100 select-none',
          isDragging
            ? 'border-purple-700 bg-purple-50'
            : 'border-rule bg-white hover:border-ink-4 hover:bg-surface',
        )}
      >
        <div className="w-10 h-10 rounded-card bg-surface border border-rule flex items-center justify-center">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M9 12V4M9 4L6 7M9 4l3 3" stroke="#7A7A85" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3 14h12" stroke="#7A7A85" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-ink">Drop CVs here or click to browse</p>
          <p className="text-xs text-ink-3 mt-0.5">PDF, DOCX, or HTML · up to {maxFiles} files</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.html,.htm,application/pdf"
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
      </div>

      {/* Near-limit warning */}
      {nearLimit && (
        <p className="text-xs text-review-text">
          {files.length} of {maxFiles} files added. Close to the limit.
        </p>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-ink-3 font-mono">{files.length} file{files.length !== 1 ? 's' : ''}</p>
            <Button variant="ghost" size="sm" onClick={clearAll}>
              Clear all
            </Button>
          </div>
          <div className="rounded-card border border-rule overflow-hidden bg-white">
            {files.map(({ file, id }, i) => (
              <div
                key={id}
                className={cn(
                  'flex items-center justify-between px-3 py-2.5',
                  i < files.length - 1 && 'border-b border-rule',
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="flex-shrink-0">
                    <path d="M3 1h6l3 3v9H3V1z" stroke="#B0B0BA" strokeWidth="1.2" strokeLinejoin="round" />
                    <path d="M9 1v3h3" stroke="#B0B0BA" strokeWidth="1.2" strokeLinejoin="round" />
                  </svg>
                  <span className="font-mono text-xs text-ink-2 truncate">{file.name}</span>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                  <span className="font-mono text-xs text-ink-4">{formatBytes(file.size)}</span>
                  <button
                    onClick={() => removeFile(id)}
                    className="text-ink-4 hover:text-ink transition-colors outline-none focus-visible:text-ink"
                    aria-label={`Remove ${file.name}`}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
