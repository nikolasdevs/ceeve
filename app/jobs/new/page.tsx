'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Nav } from '@/components/layout/Nav'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { CriteriaBuilder } from '@/components/features/CriteriaBuilder'
import type { MustHaveRule, NiceToHave } from '@/types'

function isValidWeight(niceToHave: NiceToHave[]): boolean {
  if (niceToHave.length === 0) return false
  const total = niceToHave.reduce((sum, n) => sum + n.weight, 0)
  return Math.abs(total - 1) < 0.001
}

export default function NewJobPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [title, setTitle] = useState('')
  const [mustHave, setMustHave] = useState<MustHaveRule[]>([])
  const [niceToHave, setNiceToHave] = useState<NiceToHave[]>([
    { criterion: '', weight: 1 },
  ])
  const [error, setError] = useState<string | null>(null)

  const canSave =
    title.trim().length > 0 &&
    niceToHave.every((n) => n.criterion.trim().length > 0) &&
    isValidWeight(niceToHave)

  async function handleSave() {
    if (!canSave) return
    setError(null)

    startTransition(async () => {
      try {
        const res = await fetch('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            config: { mustHave, niceToHave },
          }),
        })

        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error ?? 'Failed to create job')
        }

        const { id } = await res.json()
        router.push(`/jobs/${id}`)
        router.refresh()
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
            { label: 'New job' },
          ]}
        />

        <h1 className="text-xl font-medium tracking-tight text-ink mt-6 mb-8">
          New job
        </h1>

        <div className="flex flex-col gap-8">
          {/* Job title */}
          <Input
            label="Job title"
            hint="e.g. Senior Product Manager"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Job title"
            maxLength={120}
            autoFocus
          />

          {/* Criteria */}
          <CriteriaBuilder
            mustHave={mustHave}
            niceToHave={niceToHave}
            onMustHaveChange={setMustHave}
            onNiceToHaveChange={setNiceToHave}
          />

          {/* Weight validation hint */}
          {niceToHave.length > 0 && !isValidWeight(niceToHave) && (
            <p className="text-xs text-fail-text">
              Scoring weights must sum to 1.0 before you can save.
            </p>
          )}

          {error && (
            <p className="text-xs text-fail-text">{error}</p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-rule">
            <Button
              variant="secondary"
              onClick={() => router.push('/')}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!canSave || isPending}
            >
              {isPending ? 'Saving…' : 'Save job'}
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
