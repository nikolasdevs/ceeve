import { cn } from '@/lib/utils'
import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-[5px]">
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              'text-xs font-medium',
              error ? 'text-fail-text' : 'text-ink-2',
            )}
          >
            {label}
          </label>
        )}

        <input
          ref={ref}
          id={inputId}
          className={cn(
            'h-[34px] w-full rounded-input border bg-white px-[11px]',
            'font-sans text-base text-ink placeholder:text-ink-4',
            'outline-none transition-[border-color,box-shadow] duration-100',
            error
              ? 'border-fail-text focus:border-fail-text focus:shadow-focus-error'
              : 'border-[#D1D1DA] focus:border-purple-700 focus:shadow-focus',
            className,
          )}
          {...props}
        />

        {error && (
          <p className="text-xs text-fail-text">{error}</p>
        )}
        {hint && !error && (
          <p className="text-xs text-ink-3 leading-relaxed">{hint}</p>
        )}
      </div>
    )
  },
)

Input.displayName = 'Input'
