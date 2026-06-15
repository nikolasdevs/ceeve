'use client'

import { useEffect } from 'react'
import { cn, formatScore, scoreBand } from '@/lib/utils'
import { ScoreChip } from '@/components/ui/ScoreChip'
import { Badge } from '@/components/ui/Badge'
import type { CandidateRow, JobConfig } from '@/types'

interface CandidateDrawerProps {
  candidate: CandidateRow | null
  config: JobConfig
  onClose: () => void
  onPrev: () => void
  onNext: () => void
  hasPrev: boolean
  hasNext: boolean
}

export function CandidateDrawer({
  candidate,
  config,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: CandidateDrawerProps) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && hasPrev) onPrev()
      if (e.key === 'ArrowRight' && hasNext) onNext()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose, onPrev, onNext, hasPrev, hasNext])

  if (!candidate) return null

  const isScored = candidate.status === 'SCORED'

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 z-40"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Candidate detail"
        className={cn(
          'fixed right-0 top-0 bottom-0 z-50',
          'w-full max-w-drawer bg-white border-l border-rule',
          'flex flex-col overflow-hidden',
          'animate-in slide-in-from-right duration-200',
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-rule flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs text-ink-2 truncate">{candidate.filename}</span>
            <Badge
              variant={
                candidate.status === 'SCORED' ? 'scored'
                : candidate.status === 'EXCLUDED' ? 'excluded'
                : 'error'
              }
            />
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 ml-3">
            <button
              onClick={onPrev}
              disabled={!hasPrev}
              className="p-1.5 rounded text-ink-3 hover:text-ink disabled:opacity-30 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-purple-700"
              aria-label="Previous candidate"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              onClick={onNext}
              disabled={!hasNext}
              className="p-1.5 rounded text-ink-3 hover:text-ink disabled:opacity-30 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-purple-700"
              aria-label="Next candidate"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 ml-1 rounded text-ink-3 hover:text-ink transition-colors outline-none focus-visible:ring-2 focus-visible:ring-purple-700"
              aria-label="Close"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {isScored && candidate.overall_score != null ? (
            <>
              {/* Overall score */}
              <div className="mb-6">
                <p className="text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 mb-2">
                  Overall score
                </p>
                <p className="font-mono text-[40px] font-medium tracking-tight leading-none text-purple-800">
                  {formatScore(candidate.overall_score)}
                </p>
              </div>

              {/* Per-criterion breakdown */}
              <div>
                <p className="text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 mb-3">
                  Criteria breakdown
                </p>
                <div className="flex flex-col gap-4">
                  {config.niceToHave.map((n) => {
                    const cs = candidate.scores?.[n.criterion]
                    return (
                      <div key={n.criterion} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-ink leading-snug flex-1">
                            {n.criterion}
                          </span>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-2xs font-mono text-ink-4">
                              {Math.round(n.weight * 100)}%
                            </span>
                            {cs ? (
                              <ScoreChip score={cs.score} />
                            ) : (
                              <span className="font-mono text-xs text-ink-4">—</span>
                            )}
                          </div>
                        </div>
                        {cs?.reason && (
                          <p className="text-xs text-ink-3 leading-relaxed border-l-2 border-rule pl-3">
                            {cs.reason}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-ink">Not scored</p>
              {candidate.exclusion_reason && (
                <p className="text-sm text-ink-3">
                  Excluded — {candidate.exclusion_reason}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="px-5 py-3 border-t border-rule flex-shrink-0">
          <p className="text-xs text-ink-4 font-mono">
            ← → arrow keys to navigate · Esc to close
          </p>
        </div>
      </aside>
    </>
  )
}
