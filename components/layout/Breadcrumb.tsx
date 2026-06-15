import Link from 'next/link'
import { cn } from '@/lib/utils'

interface BreadcrumbItem {
  label: string
  href?: string
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn('flex items-center gap-1.5', className)}
    >
      {items.map((item, i) => {
        const isLast = i === items.length - 1
        return (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && (
              <span className="text-ink-4 text-xs" aria-hidden="true">/</span>
            )}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="text-xs text-ink-3 hover:text-ink transition-colors outline-none focus-visible:text-ink"
              >
                {item.label}
              </Link>
            ) : (
              <span className={cn('text-xs', isLast ? 'text-ink font-medium' : 'text-ink-3')}>
                {item.label}
              </span>
            )}
          </span>
        )
      })}
    </nav>
  )
}
