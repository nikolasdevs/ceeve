import { cn } from '@/lib/utils'
import { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: boolean
}

export function Card({ padding = true, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'bg-white border border-rule rounded-card',
        padding && 'p-4',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

interface MetricCardProps {
  label: string
  value: string | number
  sub?: string
  purple?: boolean
  valueClassName?: string
}

export function MetricCard({ label, value, sub, purple, valueClassName }: MetricCardProps) {
  return (
    <Card className="px-[18px] py-4">
      <p className="text-2xs font-medium uppercase tracking-[0.06em] text-ink-3 mb-2">
        {label}
      </p>
      <p className={cn(
        'font-mono text-[30px] font-medium tracking-tight leading-none mb-1',
        valueClassName ?? (purple ? 'text-purple-800' : 'text-ink'),
      )}>
        {value}
      </p>
      {sub && (
        <p className="text-xs text-ink-3">{sub}</p>
      )}
    </Card>
  )
}
