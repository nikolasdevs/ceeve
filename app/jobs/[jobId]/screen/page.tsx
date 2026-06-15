'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Nav } from '@/components/layout/Nav'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { DropZone } from '@/components/features/DropZone'

interface PageProps {
  params: { jobId: string }
}

export default function ScreenPage({ params }: PageProps) {
  const { jobId } = params
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)

  const canScreen = files.length > 0

  async function handleScreen() {
    if (!canScreen) return
    setError(null)

    startTransition(async () => {
      try {
        const formData = new FormData()
        files.forEach((f) => formData.append('files', f))

        const res = await fetch(`/api/screen/${jobId}`, {
          method: 'POST',
          body: formData,
        })

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error ?? 'Failed to start screening')
        }

        const { runId } = await res.json()
        router.push(`/jobs/${jobId}/results/${runId}`)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      }
    })
  }

  return (
    <div className="min-h-screen bg-surface">
      <Nav />
      <main className="max-w-[640px] mx-auto px-6 py-10">
        <Breadcrumb
          items={[
            { label: 'Jobs', href: '/' },
            { label: 'Job', href: `/jobs/${jobId}` },
            { label: 'Screen CVs' },
          ]}
        />

        <h1 className="text-xl font-medium tracking-tight text-ink mt-6 mb-2">
          Screen CVs
        </h1>
        <p className="text-xs text-ink-3 mb-8">
          Upload PDF or Word files. Ceeve will parse, anonymise, and score each CV against your criteria.
        </p>

        <div className="flex flex-col gap-6">
          <DropZone onFilesChange={setFiles} />

          {/* File count summary */}
          {files.length > 0 && (
            <div className="bg-white border border-rule rounded-card px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-ink">
                <span className="font-mono font-medium">{files.length}</span>{' '}
                {files.length === 1 ? 'file' : 'files'} ready to screen
              </span>
              <span className="text-xs text-ink-4 font-mono">
                {(files.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024)).toFixed(1)} MB total
              </span>
            </div>
          )}

          {error && (
            <p className="text-xs text-fail-text">{error}</p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-rule">
            <Button
              variant="secondary"
              onClick={() => router.push(`/jobs/${jobId}`)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleScreen}
              disabled={!canScreen || isPending}
            >
              {isPending
                ? 'Starting…'
                : `Screen ${files.length > 0 ? `${files.length} ` : ''}CV${files.length !== 1 ? 's' : ''}`}
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
