// GET /api/results/[runId]
//
// Returns the run record, the parent job config, and all candidate rows.
// Called by the results page every 2 s while the run is PENDING or SCORING.

export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-server'
import type { ResultsResponse } from '@/types'

interface RouteParams {
  params: { runId: string }
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { runId } = params

  // Fetch run
  const { data: run, error: runErr } = await supabaseAdmin
    .from('runs')
    .select('*')
    .eq('id', runId)
    .single()

  if (runErr || !run) {
    return NextResponse.json({ error: 'Run not found' }, { status: 404 })
  }

  // Fetch parent job (for config + title — needed by the results UI)
  const { data: job, error: jobErr } = await supabaseAdmin
    .from('jobs')
    .select('title, config')
    .eq('id', run.job_id)
    .single()

  if (jobErr || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  // Fetch all candidates for this run, newest first
  const { data: candidates, error: candErr } = await supabaseAdmin
    .from('candidates')
    .select('*')
    .eq('run_id', runId)
    .order('overall_score', { ascending: false, nullsFirst: false })

  if (candErr) {
    return NextResponse.json({ error: candErr.message }, { status: 500 })
  }

  const payload: ResultsResponse = {
    run,
    job: { title: job.title, config: job.config },
    candidates: candidates ?? [],
  }

  return NextResponse.json(payload)
}
