// /api/jobs
// GET  — list all jobs (newest first)
// POST — create a new job

export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-server'
import type { JobConfig } from '@/types'

// ── GET /api/jobs ─────────────────────────────────────────────────────────────

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('jobs')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

// ── POST /api/jobs ────────────────────────────────────────────────────────────

interface CreateJobBody {
  title: string
  config: JobConfig
}

export async function POST(request: Request) {
  let body: CreateJobBody

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { title, config } = body

  // Validate
  if (!title?.trim()) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 })
  }
  if (!Array.isArray(config?.niceToHave) || config.niceToHave.length === 0) {
    return NextResponse.json({ error: 'At least one scoring criterion is required' }, { status: 400 })
  }

  // Verify weights sum to ~1.0
  const weightTotal = config.niceToHave.reduce((sum, c) => sum + (c.weight ?? 0), 0)
  if (Math.abs(weightTotal - 1) > 0.01) {
    return NextResponse.json(
      { error: `Criterion weights must sum to 1.0 (got ${weightTotal.toFixed(2)})` },
      { status: 400 },
    )
  }

  const { data, error } = await supabaseAdmin
    .from('jobs')
    .insert({
      title: title.trim(),
      config: {
        mustHave: config.mustHave ?? [],
        niceToHave: config.niceToHave,
      } satisfies JobConfig,
    })
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  revalidatePath('/')

  return NextResponse.json({ id: data.id }, { status: 201 })
}
