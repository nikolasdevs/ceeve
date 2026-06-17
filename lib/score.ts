// Stage 4 — LLM Scoring
// Sends anonymised CV text to Groq (LLaMA 3.3 70B) with all nice-to-have criteria.
// Uses the OpenAI-compatible Groq API — no extra package needed.
// Uses p-limit to cap concurrent API calls at 5.

import OpenAI from 'openai'
import pLimit from 'p-limit'
import type { CandidateRecord, CriterionScore, JobConfig, NiceToHave } from '@/types'

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
  timeout: 60_000,
})

const limit = pLimit(5)

// ─── Prompt ───────────────────────────────────────────────────────────────────

function buildPrompt(
  jobTitle: string,
  criteria: NiceToHave[],
  anonymisedText: string,
): string {
  const criteriaList = criteria
    .map((c, i) => `${i + 1}. ${c.criterion}`)
    .join('\n')

  const cvText = anonymisedText.slice(0, 8000)

  return `You are evaluating an anonymised CV for a ${jobTitle} role.

Score the candidate on each criterion below. Return ONLY a JSON object — no markdown, no explanation.

Required JSON format:
{
  "scores": {
    "<criterion name>": { "score": <integer 0-100>, "reason": "<one concise sentence>" }
  }
}

Scoring scale:
0–25   No evidence found
26–50  Weak evidence, well below expectations
51–70  Some evidence, below expectations
71–85  Good evidence, meets expectations
86–100 Strong evidence, clearly exceeds expectations

Criteria:
${criteriaList}

Anonymised CV:
---
${cvText}
---`
}

// ─── Response parser ──────────────────────────────────────────────────────────

interface ScorePayload {
  scores: Record<string, { score: number; reason: string }>
}

function parseScores(
  raw: string,
  criteria: NiceToHave[],
): Record<string, CriterionScore> {
  let payload: ScorePayload

  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim()

  try {
    payload = JSON.parse(cleaned)
  } catch {
    console.error('[score] Failed to parse response as JSON:', cleaned.slice(0, 200))
    return Object.fromEntries(
      criteria.map((c) => [c.criterion, { score: 0, reason: 'Scoring failed — could not parse response' }]),
    )
  }

  const result: Record<string, CriterionScore> = {}

  for (const criterion of criteria) {
    const key =
      Object.keys(payload.scores).find((k) => k === criterion.criterion) ??
      Object.keys(payload.scores).find(
        (k) => k.toLowerCase() === criterion.criterion.toLowerCase(),
      )

    if (key && typeof payload.scores[key]?.score === 'number') {
      result[criterion.criterion] = {
        score: Math.min(100, Math.max(0, Math.round(payload.scores[key].score))),
        reason: String(payload.scores[key].reason ?? ''),
      }
    } else {
      result[criterion.criterion] = { score: 0, reason: 'Criterion not evaluated' }
    }
  }

  return result
}

// ─── Overall score ────────────────────────────────────────────────────────────

function computeOverallScore(
  scores: Record<string, CriterionScore>,
  criteria: NiceToHave[],
): number {
  let total = 0
  let weightSum = 0

  for (const c of criteria) {
    const s = scores[c.criterion]
    if (s) {
      total += s.score * c.weight
      weightSum += c.weight
    }
  }

  if (weightSum === 0) return 0
  return Math.round((total / weightSum) * 10) / 10
}

// ─── Single candidate scorer ──────────────────────────────────────────────────

async function scoreOne(
  candidate: CandidateRecord,
  jobTitle: string,
  criteria: NiceToHave[],
): Promise<CandidateRecord> {
  const prompt = buildPrompt(jobTitle, criteria, candidate.anonymisedText)

  const response = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  const rawText = response.choices[0]?.message?.content ?? ''
  const scores = parseScores(rawText, criteria)
  const overallScore = computeOverallScore(scores, criteria)

  return { ...candidate, status: 'SCORED', scores, overallScore }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function scoreBatch(
  candidates: CandidateRecord[],
  config: JobConfig,
  jobTitle: string,
  onProgress?: (candidate: CandidateRecord) => Promise<void>,
): Promise<CandidateRecord[]> {
  const results: CandidateRecord[] = [...candidates]
  const scoringTasks: Promise<CandidateRecord>[] = []

  candidates.forEach((candidate, index) => {
    if (candidate.status !== 'PENDING') return

    const task = limit(async (): Promise<CandidateRecord> => {
      let scored: CandidateRecord
      try {
        scored = await scoreOne(candidate, jobTitle, config.niceToHave)
      } catch (err) {
        console.error(`[score] Error scoring ${candidate.filename}:`, err)
        scored = {
          ...candidate,
          status: 'SCORED',
          scores: Object.fromEntries(
            config.niceToHave.map((c) => [
              c.criterion,
              { score: 0, reason: 'Scoring failed due to an error' },
            ]),
          ),
          overallScore: 0,
        }
      }

      results[index] = scored
      await onProgress?.(scored)
      return scored
    })

    scoringTasks.push(task)
  })

  await Promise.all(scoringTasks)
  return results
}
