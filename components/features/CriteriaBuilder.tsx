'use client'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { MustHaveRule, NiceToHave } from '@/types'

// ─── Must-Have Rules ──────────────────────────────────────────────────────────

interface MustHaveBuilderProps {
  value: MustHaveRule[]
  onChange: (rules: MustHaveRule[]) => void
}

export function MustHaveBuilder({ value, onChange }: MustHaveBuilderProps) {
  const addKeyword = () =>
    onChange([...value, { type: 'keyword_present', keywords: [] }])

  const addMinYears = () =>
    onChange([...value, { type: 'min_years', value: 0 }])

  const remove = (i: number) =>
    onChange(value.filter((_, idx) => idx !== i))

  const update = (i: number, rule: MustHaveRule) => {
    const next = [...value]
    next[i] = rule
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-3">
      {value.map((rule, i) => (
        <div key={i} className="flex items-start gap-2">
          {rule.type === 'keyword_present' ? (
            <Input
              className="flex-1"
              placeholder="e.g. Python, SQL"
              defaultValue={rule.keywords.join(', ')}
              hint="Comma-separated keywords — at least one must appear in the CV"
              onChange={(e) =>
                update(i, {
                  type: 'keyword_present',
                  keywords: e.target.value.split(',').map((k) => k.trim()).filter(Boolean),
                })
              }
            />
          ) : (
            <Input
              className="flex-1"
              type="number"
              min={0}
              placeholder="e.g. 4"
              defaultValue={rule.type === 'min_years' ? rule.value || '' : ''}
              hint="Minimum years of experience"
              onChange={(e) =>
                update(i, { type: 'min_years', value: Number(e.target.value) })
              }
            />
          )}
          <button
            onClick={() => remove(i)}
            className="mt-[26px] text-ink-4 hover:text-ink transition-colors outline-none focus-visible:text-ink"
            aria-label="Remove rule"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={addKeyword}>
          + Required keywords
        </Button>
        <Button variant="ghost" size="sm" onClick={addMinYears}>
          + Min. years experience
        </Button>
      </div>
    </div>
  )
}

// ─── Nice-To-Have Criteria ────────────────────────────────────────────────────

interface NiceToHaveBuilderProps {
  value: NiceToHave[]
  onChange: (criteria: NiceToHave[]) => void
}

export function NiceToHaveBuilder({ value, onChange }: NiceToHaveBuilderProps) {
  const totalWeight = value.reduce((sum, c) => sum + c.weight, 0)
  const weightError = value.length > 0 && Math.abs(totalWeight - 1) > 0.001

  const add = () =>
    onChange([...value, { criterion: '', weight: 0 }])

  const remove = (i: number) =>
    onChange(value.filter((_, idx) => idx !== i))

  const update = (i: number, patch: Partial<NiceToHave>) => {
    const next = [...value]
    next[i] = { ...next[i], ...patch }
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-3">
      {value.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1">
            <Input
              placeholder="e.g. Cloud platform experience (AWS/GCP/Azure)"
              defaultValue={item.criterion}
              onChange={(e) => update(i, { criterion: e.target.value })}
            />
          </div>
          <div className="w-24 flex-shrink-0">
            <Input
              type="number"
              min={0}
              max={1}
              step={0.05}
              placeholder="0.25"
              defaultValue={item.weight || ''}
              onChange={(e) => update(i, { weight: Number(e.target.value) })}
              hint="Weight"
            />
          </div>
          <button
            onClick={() => remove(i)}
            className="mt-[26px] text-ink-4 hover:text-ink transition-colors outline-none focus-visible:text-ink"
            aria-label="Remove criterion"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}

      {/* Weight total indicator */}
      {value.length > 0 && (
        <div className={cn(
          'flex items-center gap-2 text-xs font-mono',
          weightError ? 'text-fail-text' : 'text-pass-text',
        )}>
          <div className={cn(
            'w-2 h-2 rounded-full flex-shrink-0',
            weightError ? 'bg-fail-text' : 'bg-pass-text',
          )} />
          Weights total: {totalWeight.toFixed(2)}
          {weightError
            ? ` — must equal 1.00 (${(1 - totalWeight).toFixed(2)} remaining)`
            : ' ✓'}
        </div>
      )}

      <Button variant="ghost" size="sm" onClick={add} className="self-start">
        + Add criterion
      </Button>
    </div>
  )
}

// ─── Combined builder used on the New Job page ───────────────────────────────

interface CriteriaBuilderProps {
  mustHave: MustHaveRule[]
  niceToHave: NiceToHave[]
  onMustHaveChange: (rules: MustHaveRule[]) => void
  onNiceToHaveChange: (criteria: NiceToHave[]) => void
}

export function CriteriaBuilder({
  mustHave,
  niceToHave,
  onMustHaveChange,
  onNiceToHaveChange,
}: CriteriaBuilderProps) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="text-sm font-medium text-ink mb-1">Scoring criteria</p>
        <p className="text-xs text-ink-3 mb-4">
          Each criterion is scored 0–100 by AI. Weights must total 1.0.
        </p>
        <NiceToHaveBuilder value={niceToHave} onChange={onNiceToHaveChange} />
      </div>

      <div>
        <p className="text-sm font-medium text-ink mb-1">Must-have rules</p>
        <p className="text-xs text-ink-3 mb-4">
          Candidates that fail any rule are excluded before scoring.
        </p>
        <MustHaveBuilder value={mustHave} onChange={onMustHaveChange} />
      </div>
    </div>
  )
}
