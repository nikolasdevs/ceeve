import { cn } from '@/lib/utils'

type BadgeVariant = 'scored' | 'shortlisted' | 'review' | 'excluded' | 'pending' | 'error'

interface BadgeProps {
  variant: BadgeVariant
  label?: string
  className?: string
}

const variantStyles: Record<BadgeVariant, string> = {
  shortlisted: 'bg-pass-bg text-pass-text border border-pass-border',
  scored:      'bg-pass-bg text-pass-text border border-pass-border',
  review:      'bg-review-bg text-review-text border border-review-border',
  excluded:    'bg-fail-bg text-fail-text border border-fail-border',
  error:       'bg-fail-bg text-fail-text border border-fail-border',
  pending:     'bg-surface text-ink-2 border border-rule',
}

const variantLabels: Record<BadgeVariant, string> = {
  shortlisted: 'Shortlisted',
  scored:      'Scored',
  review:      'Needs review',
  excluded:    'Excluded',
  error:       'Parse error',
  pending:     'Pending',
}

export function Badge({ variant, label, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-[9px] py-[2px]',
        'text-xs font-medium',
        variantStyles[variant],
        className,
      )}
    >
      {(variant === 'scored' || variant === 'shortlisted') && (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path d="M2 5l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {label ?? variantLabels[variant]}
    </span>
  )
}
