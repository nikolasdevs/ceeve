import { cn } from '@/lib/utils'
import { ButtonHTMLAttributes, forwardRef } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'md' | 'sm'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

const variantStyles: Record<Variant, string> = {
  primary:
    'bg-purple-800 text-white hover:bg-purple-900 active:bg-purple-950 disabled:opacity-40',
  secondary:
    'bg-white text-ink border border-rule hover:bg-surface active:bg-rule disabled:opacity-40',
  ghost:
    'bg-transparent text-ink-2 hover:text-ink hover:bg-surface active:bg-rule disabled:opacity-40',
  danger:
    'bg-transparent text-fail-text border border-fail-border hover:bg-fail-bg active:bg-fail-bg disabled:opacity-40',
}

const sizeStyles: Record<Size, string> = {
  md: 'h-[34px] px-[15px] text-[13.5px] rounded-btn',
  sm: 'h-[28px] px-[11px] text-[12.5px] rounded-btn',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', className, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 font-medium font-sans',
          'transition-colors duration-100 cursor-pointer',
          'outline-none focus-visible:ring-2 focus-visible:ring-purple-700 focus-visible:ring-offset-1',
          'disabled:cursor-not-allowed',
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      >
        {children}
      </button>
    )
  },
)

Button.displayName = 'Button'
