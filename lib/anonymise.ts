// Stage 2 — Anonymise
// Strips PII from raw text before it is sent to the LLM.
// Purely regex-based — no external NLP library required.

interface PiiPattern {
  pattern: RegExp
  replacement: string
}

const PII_PATTERNS: PiiPattern[] = [
  // Email addresses
  {
    pattern: /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g,
    replacement: '[email]',
  },
  // LinkedIn profile URLs (before generic URL catch-all)
  {
    pattern: /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s,)]+/gi,
    replacement: '[linkedin]',
  },
  // GitHub profile URLs
  {
    pattern: /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s,)]+/gi,
    replacement: '[github]',
  },
  // Generic URLs
  {
    pattern: /https?:\/\/[^\s]+/gi,
    replacement: '[url]',
  },
  // UK postcodes  e.g. SW1A 2AA, EC1A 1BB
  {
    pattern: /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/g,
    replacement: '[postcode]',
  },
  // US ZIP codes  e.g. 90210, 10001-1234
  {
    pattern: /\b\d{5}(?:-\d{4})?\b/g,
    replacement: '[zipcode]',
  },
  // Phone numbers — international and local formats
  // e.g. +44 7911 123456 / 07911123456 / (555) 867-5309
  {
    pattern:
      /(?:\+?\d{1,3}[\s\-.]?)?\(?\d{2,4}\)?[\s\-.]?\d{3,4}[\s\-.]?\d{3,4}(?:\s?(?:x|ext)\s?\d{1,5})?/g,
    replacement: '[phone]',
  },
]

/**
 * Heuristic: remove the candidate's name from the first few lines.
 * CVs almost always open with a title-cased full name on its own line.
 */
function stripName(text: string): string {
  const lines = text.split('\n')
  // A name: 2–4 title-cased words, nothing else on the line
  const nameRe = /^[A-Z][a-zÀ-ÿ'-]+(?:\s+[A-Z][a-zÀ-ÿ'-]+){1,3}$/
  for (let i = 0; i < Math.min(6, lines.length); i++) {
    if (nameRe.test(lines[i].trim())) {
      lines[i] = '[name]'
      break
    }
  }
  return lines.join('\n')
}

/**
 * Return a copy of text with PII redacted.
 * Does NOT mutate the input.
 */
export function anonymise(text: string): string {
  let result = stripName(text)
  for (const { pattern, replacement } of PII_PATTERNS) {
    // Reset lastIndex between calls (global regexes are stateful)
    pattern.lastIndex = 0
    result = result.replace(pattern, replacement)
  }
  return result
}
