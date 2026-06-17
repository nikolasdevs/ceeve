// Orchestrates the full screening pipeline for a single run.
//
//   Ingest → Parse → Anonymise → Filter (must-haves) → Score (LLM) → Persist
//
// Designed to run fire-and-forget from the /api/screen/[jobId] route handler.
// The client polls /api/results/[runId] every 2 s to see live progress.
//
// ⚠ Vercel note: Edge/Serverless functions time out after 10–60 s.
// For production with large batches, replace this with a proper background
// queue (e.g. Vercel Queues, Trigger.dev, or a worker process).

import { supabaseAdmin } from '@/lib/supabase-server'
import { parseFile } from '@/lib/parse'
import { anonymise } from '@/lib/anonymise'
import { applyMustHaves } from '@/lib/filter'
import { scoreBatch } from '@/lib/score'
import type { CandidateRecord, JobConfig } from '@/types'

interface FileInput {
  candidateId: string // pre-inserted DB row id
  filename: string
  buffer: Buffer
}

export async function runPipeline(
  runId: string,
  files: FileInput[],
  config: JobConfig,
  jobTitle: string,
): Promise<void> {
  console.log(`[pipeline] Starting run ${runId} with ${files.length} file(s)`)

  // ── Mark run as SCORING ──────────────────────────────────────────────────
  await supabaseAdmin
    .from('runs')
    .update({ status: 'SCORING' })
    .eq('id', runId)

  try {
    // ── Stage 1: Parse ─────────────────────────────────────────────────────
    console.log(`[pipeline] Stage 1: Parsing ${files.length} file(s)…`)
    const candidates: CandidateRecord[] = await Promise.all(
      files.map(async ({ candidateId, filename, buffer }) => {
        const { text, error } = await parseFile(buffer, filename)

        if (error) {
          // Persist failure immediately so the UI shows it without waiting
          await supabaseAdmin
            .from('candidates')
            .update({ status: 'PARSE_ERROR', exclusion_reason: error })
            .eq('id', candidateId)

          return {
            id: candidateId,
            filename,
            text: '',
            anonymisedText: '',
            status: 'PARSE_ERROR' as const,
            exclusionReason: error,
            scores: {},
            overallScore: 0,
          }
        }

        return {
          id: candidateId,
          filename,
          text,
          anonymisedText: '',
          status: 'PENDING' as const,
          scores: {},
          overallScore: 0,
        }
      }),
    )

    console.log(`[pipeline] Stage 1 complete. Parsed: ${candidates.filter(c => c.status === 'PENDING').length} ok, ${candidates.filter(c => c.status === 'PARSE_ERROR').length} errors`)

    // ── Stage 2: Anonymise ─────────────────────────────────────────────────
    console.log(`[pipeline] Stage 2: Anonymising…`)
    const anonymised = candidates.map((c) =>
      c.status === 'PENDING'
        ? { ...c, anonymisedText: anonymise(c.text) }
        : c,
    )

    // ── Stage 3: Must-have filter ──────────────────────────────────────────
    console.log(`[pipeline] Stage 3: Applying must-have filters…`)
    const filtered = applyMustHaves(anonymised, config)

    // Persist any exclusions now (before waiting for LLM)
    await Promise.all(
      filtered
        .filter((c) => c.status === 'EXCLUDED')
        .map((c) =>
          supabaseAdmin
            .from('candidates')
            .update({ status: 'EXCLUDED', exclusion_reason: c.exclusionReason ?? null })
            .eq('id', c.id),
        ),
    )

    console.log(`[pipeline] Stage 3 complete. Passing: ${filtered.filter(c => c.status === 'PENDING').length}, Excluded: ${filtered.filter(c => c.status === 'EXCLUDED').length}`)

    // ── Stage 4: LLM Scoring ───────────────────────────────────────────────
    console.log(`[pipeline] Stage 4: LLM scoring…`)
    await scoreBatch(filtered, config, jobTitle, async (scored) => {
      console.log(`[pipeline] Scored: ${scored.filename} → ${scored.overallScore} (id=${scored.id})`)
      const { data: updateData, error: updateErr } = await supabaseAdmin
        .from('candidates')
        .update({
          status: scored.status,
          overall_score: scored.overallScore,
          scores: scored.scores,
          exclusion_reason: scored.exclusionReason ?? null,
        })
        .eq('id', scored.id)
        .select('id, status')
      if (updateErr) console.error(`[pipeline] DB write failed for ${scored.filename}:`, updateErr)
      else console.log(`[pipeline] DB write result for ${scored.filename}:`, updateData)
    })

    // ── Mark run as COMPLETE ───────────────────────────────────────────────
    console.log(`[pipeline] Run ${runId} complete ✓`)
    const { error: completeErr } = await supabaseAdmin
      .from('runs')
      .update({ status: 'COMPLETE' })
      .eq('id', runId)
    if (completeErr) console.error(`[pipeline] Failed to mark run COMPLETE:`, completeErr)
  } catch (err) {
    console.error(`[pipeline] Fatal error on run ${runId}:`, err)
    await supabaseAdmin
      .from('runs')
      .update({ status: 'ERROR' })
      .eq('id', runId)
  }
}
