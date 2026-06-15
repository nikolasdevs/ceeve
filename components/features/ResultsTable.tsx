'use client'

import { useState } from 'react'
import { cn, formatScore } from '@/lib/utils'
import { ScoreChip } from '@/components/ui/ScoreChip'
import { Badge } from '@/components/ui/Badge'
import type { CandidateRow, JobConfig } from '@/types'
import type { ComponentProps } from 'react'

type BadgeVariant = ComponentProps<typeof Badge>['variant']

function statusToBadge(status: string): BadgeVariant {
  if (status === 'SCORED')      return 'scored'
  if (status === 'EXCLUDED')    return 'excluded'
  if (status === 'PARSE_ERROR') return 'error'
  return 'pending'
}

type SortField = 'overall_score' | 'filename' | string
type SortDir = 'asc' | 'desc'

interface ResultsTableProps {
  candidates: CandidateRow[]
  config: JobConfig
  onSelectCandidate: (candidate: CandidateRow) => void
}

function SortIcon({ field, active, dir }: { field: string; active: boolean; dir: SortDir }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      className={cn('inline-block ml-1 transition-opacity', active ? 'opacity-100' : 'opacity-30')}
    >
      {dir === 'asc' || !active ? (
        <path d="M5 2v6M2 5l3-3 3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M5 8V2M2 5l3 3 3-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}

export function ResultsTable({ candidates, config, onSelectCandidate }: ResultsTableProps) {
  const [sortField, setSortField] = useState<SortField>('overall_score')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const sorted = [...candidates].sort((a, b) => {
    let av: number | string
    let bv: number | string

    if (sortField === 'overall_score') {
      av = a.overall_score ?? -1
      bv = b.overall_score ?? -1
    } else if (sortField === 'filename') {
      av = a.filename
      bv = b.filename
    } else {
      av = (a.scores?.[sortField]?.score ?? -1)
      bv = (b.scores?.[sortField]?.score ?? -1)
    }

    if (av < bv) return sortDir === 'asc' ? -1 : 1
    if (av > bv) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  const thClass = 'text-left text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 px-3 py-[9px] bg-surface border-b border-rule whitespace-nowrap select-none'
  const tdClass = 'px-3 py-[11px] border-b border-rule text-sm align-middle'

  const scored    = candidates.filter((c) => c.status === 'SCORED')
  const excluded  = candidates.filter((c) => c.status !== 'SCORED')
  let rank = 0

  return (
    <div className="rounded-card border border-rule overflow-hidden">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className={cn(thClass, 'w-9')}>#</th>
            <th
              className={cn(thClass, 'cursor-pointer hover:text-ink')}
              onClick={() => toggleSort('filename')}
            >
              File
              <SortIcon field="filename" active={sortField === 'filename'} dir={sortDir} />
            </th>
            {config.niceToHave.map((n) => (
              <th
                key={n.criterion}
                className={cn(thClass, 'cursor-pointer hover:text-ink')}
                onClick={() => toggleSort(n.criterion)}
                title={n.criterion}
              >
                <span className="max-w-[100px] truncate block">
                  {n.criterion.split(' ')[0]}
                  <span className="text-ink-4 font-normal ml-1">({Math.round(n.weight * 100)}%)</span>
                </span>
                <SortIcon field={n.criterion} active={sortField === n.criterion} dir={sortDir} />
              </th>
            ))}
            <th
              className={cn(thClass, 'cursor-pointer hover:text-ink')}
              onClick={() => toggleSort('overall_score')}
            >
              Score
              <SortIcon field="overall_score" active={sortField === 'overall_score'} dir={sortDir} />
            </th>
            <th className={cn(thClass, 'w-28')}>Status</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((candidate) => {
            const isScored = candidate.status === 'SCORED'
            if (isScored) rank++

            return (
              <tr
                key={candidate.id}
                onClick={() => onSelectCandidate(candidate)}
                className={cn(
                  'cursor-pointer transition-colors hover:bg-[#FAFAFA]',
                  !isScored && 'opacity-60',
                )}
              >
                {/* Rank */}
                <td className={cn(tdClass, 'font-mono text-xs text-ink-4')}>
                  {isScored ? rank : '—'}
                </td>

                {/* Filename */}
                <td className={cn(tdClass)}>
                  <span className="font-mono text-xs text-ink-2 max-w-[180px] truncate block">
                    {candidate.filename}
                  </span>
                </td>

                {/* Per-criterion scores */}
                {config.niceToHave.map((n) => (
                  <td key={n.criterion} className={tdClass}>
                    {isScored && candidate.scores?.[n.criterion] ? (
                      <ScoreChip score={candidate.scores[n.criterion].score} />
                    ) : (
                      <span className="text-ink-4 font-mono text-xs">—</span>
                    )}
                  </td>
                ))}

                {/* Overall score */}
                <td className={tdClass}>
                  {isScored && candidate.overall_score != null ? (
                    <span className="font-mono text-sm font-medium text-purple-800">
                      {formatScore(candidate.overall_score)}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-ink-4">—</span>
                  )}
                </td>

                {/* Status badge */}
                <td className={tdClass}>
                  <Badge variant={statusToBadge(candidate.status)} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
