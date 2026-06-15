import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Utility for merging Tailwind classes safely
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Determine score band for colour coding
export function scoreBand(score: number): 'pass' | 'review' | 'fail' {
  if (score >= 70) return 'pass'
  if (score >= 40) return 'review'
  return 'fail'
}

// Format a score for display — always 1 decimal place
export function formatScore(score: number): string {
  return score.toFixed(1)
}
