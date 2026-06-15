import { cn } from '@/lib/utils'
import { scoreBand, formatScore } from '@/lib/utils'

interface ScoreChipProps {
  score: number
  className?: string
}

const bandStyles = {
  pass:   'bg-pass-bg text-pass-text',
  review: 'bg-review-bg text-review-text',
  fail:   'bg-fail-bg text-fail-text',
}

export function ScoreChip({ score, className }: ScoreChipProps) {
  const band = scoreBand(score)

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center',
        'min-w-[38px] h-[22px] px-[7px] rounded-chip',
        'font-mono text-xs font-medium tabular-nums',
        bandStyles[band],
        className,
      )}
    >
      {formatScore(score)}
    </span>
  )
}
