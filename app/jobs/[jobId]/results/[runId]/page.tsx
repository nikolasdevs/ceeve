'use client'

import { useState, useEffect, useCallback } from 'react'
import { Nav } from '@/components/layout/Nav'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { MetricCard } from '@/components/ui/Card'
import { Tabs, TabList, Tab, TabPanel } from '@/components/ui/Tabs'
import { ResultsTable } from '@/components/features/ResultsTable'
import { CandidateDrawer } from '@/components/features/CandidateDrawer'
import type { CandidateRow, JobConfig, RunRow } from '@/types'

// ──────────────────────────────────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────────────────────────────────
interface ResultsPayload {
  run: RunRow
  job: { title: string; config: JobConfig }
  candidates: CandidateRow[]
}

interface PageProps {
  params: { jobId: string; runId: string }
}

// ──────────────────────────────────────────────────────────────────────────────
// Live progress bar (shown while run status is PENDING or SCORING)
// ──────────────────────────────────────────────────────────────────────────────
function ProgressBar({ scored, total }: { scored: number; total: number }) {
  const pct = total > 0 ? Math.round((scored / total) * 100) : 0
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-1 bg-rule rounded-full overflow-hidden">
        <div
          className="h-full bg-purple-800 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs text-ink-3 tabular-nums flex-shrink-0">
        {scored} / {total}
      </span>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// Log tab — shows exclusion reasons + parse errors
// ──────────────────────────────────────────────────────────────────────────────
function LogTab({ candidates }: { candidates: CandidateRow[] }) {
  const issues = candidates.filter(
    (c) => c.status === 'EXCLUDED' || c.status === 'PARSE_ERROR',
  )

  if (issues.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-ink-3">No exclusions or errors.</p>
      </div>
    )
  }

  return (
    <div className="rounded-card border border-rule overflow-hidden">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="text-left text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 px-4 py-[9px] bg-surface border-b border-rule">
              File
            </th>
            <th className="text-left text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 px-4 py-[9px] bg-surface border-b border-rule">
              Reason
            </th>
          </tr>
        </thead>
        <tbody>
          {issues.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-[11px] border-b border-rule font-mono text-xs text-ink-2">
                {c.filename}
              </td>
              <td className="px-4 py-[11px] border-b border-rule text-xs text-ink-3">
                {c.exclusion_reason ?? c.status}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────────
// Page
// ──────────────────────────────────────────────────────────────────────────────
export default function ResultsPage({ params }: PageProps) {
  const { jobId, runId } = params

  const [data, setData] = useState<ResultsPayload | null>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateRow | null>(null)

  // ── Polling ────────────────────────────────────────────────────────────────
  const fetchResults = useCallback(async () => {
    try {
      const res = await fetch(`/api/results/${runId}`)
      if (!res.ok) throw new Error('Failed to load results')
      const payload: ResultsPayload = await res.json()
      setData(payload)
      setFetchError(null)
      return payload.run.status
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Error loading results')
      return 'ERROR'
    }
  }, [runId])

  useEffect(() => {
    fetchResults()
  }, [fetchResults])

  useEffect(() => {
    if (!data) return
    if (data.run.status !== 'PENDING' && data.run.status !== 'SCORING') return

    // Poll every 2 s while run is active
    const interval = setInterval(async () => {
      const status = await fetchResults()
      if (status !== 'PENDING' && status !== 'SCORING') {
        clearInterval(interval)
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [data?.run.status, fetchResults])

  // ── Candidate drawer nav ───────────────────────────────────────────────────
  const scored = data?.candidates.filter((c) => c.status === 'SCORED') ?? []
  const excluded = data?.candidates.filter((c) => c.status !== 'SCORED') ?? []
  const all = [...scored, ...excluded]

  const currentIndex = selectedCandidate
    ? all.findIndex((c) => c.id === selectedCandidate.id)
    : -1

  const handlePrev = () => {
    if (currentIndex > 0) setSelectedCandidate(all[currentIndex - 1])
  }

  const handleNext = () => {
    if (currentIndex < all.length - 1) setSelectedCandidate(all[currentIndex + 1])
  }

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (!data && !fetchError) {
    return (
      <div className="min-h-screen bg-surface">
        <Nav />
        <main className="max-w-content mx-auto px-6 py-10">
          <div className="h-4 w-48 bg-rule rounded animate-pulse mb-10" />
          <div className="grid grid-cols-3 gap-4 mb-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[88px] bg-white border border-rule rounded-card animate-pulse" />
            ))}
          </div>
          <div className="h-64 bg-white border border-rule rounded-card animate-pulse" />
        </main>
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="min-h-screen bg-surface">
        <Nav />
        <main className="max-w-content mx-auto px-6 py-10">
          <p className="text-sm text-fail-text">{fetchError}</p>
        </main>
      </div>
    )
  }

  const { run, job, candidates } = data!
  const allDone = candidates.length > 0 && candidates.every(
    (c) => c.status === 'SCORED' || c.status === 'EXCLUDED' || c.status === 'PARSE_ERROR',
  )
  const isLive = (run.status === 'PENDING' || run.status === 'SCORING') && !allDone
  const scoredCount = candidates.filter((c) => c.status === 'SCORED').length
  const excludedCount = candidates.filter((c) => c.status === 'EXCLUDED').length
  const topScore = scored.length > 0
    ? Math.max(...scored.map((c) => c.overall_score ?? 0))
    : null

  return (
    <div className="min-h-screen bg-surface">
      <Nav />
      <main className="max-w-content mx-auto px-6 py-10">
        <Breadcrumb
          items={[
            { label: 'Jobs', href: '/' },
            { label: job.title, href: `/jobs/${jobId}` },
            { label: 'Results' },
          ]}
        />

        <div className="flex items-start justify-between gap-4 mt-6 mb-6">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-ink">{job.title}</h1>
            <p className="text-xs text-ink-3 mt-1">
              Run {runId.slice(0, 8)} ·{' '}
              {new Date(run.created_at).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          {isLive && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-ink-3 mt-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              Screening…
            </span>
          )}
        </div>

        {/* Live progress bar */}
        {isLive && (
          <div className="mb-6">
            <ProgressBar scored={scoredCount} total={candidates.length} />
          </div>
        )}

        {/* Metric cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <MetricCard
            label="Total CVs"
            value={String(candidates.length)}
          />
          <MetricCard
            label="Shortlisted"
            value={String(scoredCount)}
            sub={excludedCount > 0 ? `${excludedCount} excluded` : undefined}
          />
          <MetricCard
            label="Top score"
            value={topScore != null ? topScore.toFixed(1) : '—'}
            purple={topScore != null}
          />
        </div>

        {/* Tabs */}
        <Tabs defaultTab="results">
          <TabList>
            <Tab id="results">
              Results
              <span className="ml-1.5 font-mono text-2xs text-ink-4">({scoredCount})</span>
            </Tab>
            <Tab id="exclusions">
              Exclusions
              <span className="ml-1.5 font-mono text-2xs text-ink-4">({excludedCount})</span>
            </Tab>
            <Tab id="log">Log</Tab>
          </TabList>

          <TabPanel id="results" className="mt-4">
            {scoredCount === 0 && !isLive ? (
              <div className="py-12 text-center">
                <p className="text-sm text-ink-3">No scored candidates yet.</p>
              </div>
            ) : (
              <ResultsTable
                candidates={candidates.filter((c) => c.status === 'SCORED')}
                config={job.config}
                onSelectCandidate={setSelectedCandidate}
              />
            )}
          </TabPanel>

          <TabPanel id="exclusions" className="mt-4">
            {excludedCount === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm text-ink-3">No exclusions.</p>
              </div>
            ) : (
              <ResultsTable
                candidates={candidates.filter((c) => c.status === 'EXCLUDED')}
                config={job.config}
                onSelectCandidate={setSelectedCandidate}
              />
            )}
          </TabPanel>

          <TabPanel id="log" className="mt-4">
            <LogTab candidates={candidates} />
          </TabPanel>
        </Tabs>
      </main>

      {/* Candidate detail drawer */}
      <CandidateDrawer
        candidate={selectedCandidate}
        config={job.config}
        onClose={() => setSelectedCandidate(null)}
        onPrev={handlePrev}
        onNext={handleNext}
        hasPrev={currentIndex > 0}
        hasNext={currentIndex < all.length - 1}
      />
    </div>
  )
}
