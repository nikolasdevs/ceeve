// Stage 3 — Must-Have Filter
// Deterministic checks that run BEFORE LLM scoring.
// Any candidate that fails a rule is marked EXCLUDED with a reason.
// Runs on raw text (not anonymised) so keyword/regex checks work on the full CV.

import type { CandidateRecord, JobConfig, MustHaveRule } from '@/types'

// ─── Rule checkers ────────────────────────────────────────────────────────────

/**
 * keyword_present: AT LEAST ONE keyword must appear (case-insensitive) anywhere
 * in the text. Keywords within a rule are OR-ed; create separate rules for AND.
 */
function checkKeywordPresent(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase()
  return keywords.some((kw) => lower.includes(kw.trim().toLowerCase()))
}

/**
 * min_years: find the largest "N years" mention in the text and check it
 * meets the threshold. Matches patterns like "5 years", "3+ yrs", "10 years'".
 */
function extractMaxYears(text: string): number {
  const pattern = /(\d+)\+?\s*(?:years?|yrs?)(?:\s*(?:of|'s?)?\s*(?:experience|exp))?/gi
  let max = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text)) !== null) {
    const n = parseInt(match[1], 10)
    if (!isNaN(n)) max = Math.max(max, n)
  }
  return max
}

function checkMinYears(text: string, minYears: number): boolean {
  return extractMaxYears(text) >= minYears
}

/**
 * custom_regex: test the user-provided regex against the full text.
 * An invalid regex is treated as a pass (fail-safe — don't punish candidates
 * for a badly-written rule).
 */
function checkCustomRegex(text: string, pattern: string): boolean {
  try {
    return new RegExp(pattern, 'i').test(text)
  } catch {
    console.warn(`[filter] Invalid custom_regex pattern: ${pattern}`)
    return true
  }
}

function describeFailure(rule: MustHaveRule): string {
  switch (rule.type) {
    case 'keyword_present':
      return `Missing required qualification — none of [${rule.keywords.join(', ')}] found`
    case 'min_years':
      return `Does not meet the minimum ${rule.value} year${rule.value !== 1 ? 's' : ''} of experience`
    case 'custom_regex':
      return `Failed a required criteria check`
  }
}

function passesRule(text: string, rule: MustHaveRule): boolean {
  switch (rule.type) {
    case 'keyword_present':
      return checkKeywordPresent(text, rule.keywords)
    case 'min_years':
      return checkMinYears(text, rule.value)
    case 'custom_regex':
      return checkCustomRegex(text, rule.pattern)
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Apply all must-have rules to a batch of candidates.
 * Candidates with status !== 'PENDING' are passed through unchanged
 * (e.g. PARSE_ERROR candidates skip this stage).
 */
export function applyMustHaves(
  candidates: CandidateRecord[],
  config: JobConfig,
): CandidateRecord[] {
  if (config.mustHave.length === 0) return candidates

  return candidates.map((candidate) => {
    // Already failed a previous stage
    if (candidate.status !== 'PENDING') return candidate

    for (const rule of config.mustHave) {
      if (!passesRule(candidate.text, rule)) {
        return {
          ...candidate,
          status: 'EXCLUDED' as const,
          exclusionReason: describeFailure(rule),
        }
      }
    }

    return candidate
  })
}
