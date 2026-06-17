// POST /api/screen/[jobId]
//
// Accepts a multipart/form-data body with one or more CV files (field: "files").

export const dynamic = 'force-dynamic'
// 1. Creates a run row (status: PENDING)
// 2. Inserts a PENDING candidate row for each file
// 3. Returns { runId } immediately
// 4. Fires the full pipeline asynchronously (parse → anonymise → filter → score)
//
// The client polls /api/results/[runId] every 2 s to see live progress.

import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'
import { runPipeline } from '@/lib/pipeline'

const MAX_FILES = 200
const MAX_FILE_SIZE_MB = 10

interface RouteParams {
  params: { jobId: string }
}

export async function POST(request: Request, { params }: RouteParams) {
  const { jobId } = params

  // ── 1. Parse the multipart body ─────────────────────────────────────────────
  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 })
  }

  const rawFiles = formData.getAll('files')
  const files = rawFiles.filter((f): f is File => f instanceof File && f.size > 0)

  if (files.length === 0) {
    return NextResponse.json({ error: 'No files provided' }, { status: 400 })
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { error: `Maximum ${MAX_FILES} files per run` },
      { status: 400 },
    )
  }

  const oversized = files.find((f) => f.size > MAX_FILE_SIZE_MB * 1024 * 1024)
  if (oversized) {
    return NextResponse.json(
      { error: `${oversized.name} exceeds the ${MAX_FILE_SIZE_MB} MB limit` },
      { status: 400 },
    )
  }

  // ── 2. Verify the job exists ────────────────────────────────────────────────
  const { data: job, error: jobErr } = await supabaseAdmin
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .single()

  if (jobErr || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  // ── 3. Create run row ───────────────────────────────────────────────────────
  const { data: run, error: runErr } = await supabaseAdmin
    .from('runs')
    .insert({ job_id: jobId, status: 'PENDING' })
    .select('id')
    .single()

  if (runErr || !run) {
    return NextResponse.json({ error: 'Failed to create run' }, { status: 500 })
  }

  const runId: string = run.id

  // ── 4. Read file buffers + insert PENDING candidate rows ────────────────────
  const fileInputs: { candidateId: string; filename: string; buffer: Buffer }[] = []

  for (const file of files) {
    const candidateId = crypto.randomUUID()

    const { error: insertErr } = await supabaseAdmin.from('candidates').insert({
      id: candidateId,
      run_id: runId,
      filename: file.name,
      status: 'PENDING',
    })

    if (insertErr) {
      console.error('[screen] Failed to insert candidate row:', insertErr)
      continue
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    fileInputs.push({ candidateId, filename: file.name, buffer })
  }

  if (fileInputs.length === 0) {
    await supabaseAdmin.from('runs').update({ status: 'ERROR' }).eq('id', runId)
    return NextResponse.json({ error: 'Failed to queue any files' }, { status: 500 })
  }

  // ── 5. Return runId immediately, fire pipeline in background ────────────────
  //
  // The pipeline updates rows progressively so the client can poll and see
  // live results. We intentionally do NOT await — the response is sent first.
  runPipeline(runId, fileInputs, job.config, job.title).catch((err) => {
    console.error(`[screen] Unhandled pipeline error for run ${runId}:`, err)
  })

  return NextResponse.json({ runId }, { status: 202 })
}
