// ─── Job config ───────────────────────────────────────────────────────────────

export type MustHaveRule =
  | { type: 'keyword_present'; keywords: string[] }
  | { type: 'min_years'; value: number }
  | { type: 'custom_regex'; pattern: string }

export interface NiceToHave {
  criterion: string  // plain-language label sent to Claude
  weight: number     // 0..1, all weights must sum to 1.0
}

// Stored in jobs.config (JSONB) — only user-defined criteria
export interface JobConfig {
  mustHave: MustHaveRule[]
  niceToHave: NiceToHave[]
}

// ─── Pipeline ─────────────────────────────────────────────────────────────────

export interface CriterionScore {
  score: number   // 0–100
  reason: string
}

// In-memory status during pipeline; DB uses the same values
export type CandidateStatus = 'PENDING' | 'SCORED' | 'EXCLUDED' | 'PARSE_ERROR'

export interface CandidateRecord {
  id: string
  filename: string
  text: string           // raw extracted text
  anonymisedText: string // PII-stripped text sent to LLM
  status: CandidateStatus
  exclusionReason?: string
  scores: Record<string, CriterionScore>
  overallScore: number
}

// ─── Supabase rows ────────────────────────────────────────────────────────────

export interface JobRow {
  id: string
  title: string
  config: JobConfig
  created_at: string
}

export type RunStatus = 'PENDING' | 'SCORING' | 'COMPLETE' | 'ERROR'

export interface RunRow {
  id: string
  job_id: string
  status: RunStatus
  created_at: string
}

export interface CandidateRow {
  id: string
  run_id: string
  filename: string
  status: CandidateStatus
  exclusion_reason: string | null
  overall_score: number | null
  scores: Record<string, CriterionScore> | null
  created_at: string
}

// ─── API responses ────────────────────────────────────────────────────────────

export interface ScreenResponse {
  runId: string
}

export interface ResultsResponse {
  run: RunRow
  job: { title: string; config: JobConfig }
  candidates: CandidateRow[]
}
