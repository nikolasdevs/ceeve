'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

interface JobActionsProps {
  jobId: string
}

export function JobActions({ jobId }: JobActionsProps) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleDeleteClick() {
    setError(null)
    setConfirming(true)
  }

  function handleCancel() {
    setConfirming(false)
    setError(null)
  }

  function handleConfirm() {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' })
        if (!res.ok && res.status !== 204) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error ?? 'Failed to delete job')
        }
        router.push('/')
        router.refresh()
      } catch (err) {
        setConfirming(false)
        setError(err instanceof Error ? err.message : 'Something went wrong')
      }
    })
  }

  if (confirming) {
    return (
      <div className="flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-3">Delete this job?</span>
          <Button
            variant="secondary"
            onClick={handleCancel}
            disabled={isPending}
          >
            Cancel
          </Button>
          <button
            onClick={handleConfirm}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 px-3 py-[7px] rounded-btn text-sm font-medium bg-fail-bg text-fail-text border border-fail-border hover:bg-red-100 transition-colors disabled:opacity-40 outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            {isPending ? 'Deleting…' : 'Delete'}
          </button>
        </div>
        {error && <p className="text-xs text-fail-text">{error}</p>}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Link href={`/jobs/${jobId}/edit`}>
        <Button variant="secondary">Edit</Button>
      </Link>
      <button
        onClick={handleDeleteClick}
        className="inline-flex items-center gap-1.5 px-3 py-[7px] rounded-btn text-sm font-medium text-ink-3 hover:text-fail-text hover:bg-fail-bg transition-colors outline-none focus-visible:ring-2 focus-visible:ring-red-400"
      >
        Delete
      </button>
    </div>
  )
}
