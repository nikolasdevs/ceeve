// /api/jobs/[jobId]
// GET    — fetch a single job (used by the edit page)
// PUT    — update job title and/or criteria

export const dynamic = 'force-dynamic'
// DELETE — delete job (cascades to all runs + candidates via FK)

import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-server'
import type { JobConfig } from '@/types'

interface RouteParams {
  params: { jobId: string }
}

// ── GET /api/jobs/[jobId] ─────────────────────────────────────────────────────

export async function GET(_request: Request, { params }: RouteParams) {
  const { jobId } = params

  const { data, error } = await supabaseAdmin
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  return NextResponse.json(data)
}

// ── PUT /api/jobs/[jobId] ─────────────────────────────────────────────────────

interface UpdateJobBody {
  title?: string
  config?: JobConfig
}

export async function PUT(request: Request, { params }: RouteParams) {
  const { jobId } = params

  let body: UpdateJobBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { title, config } = body

  // At least one field must be provided
  if (!title && !config) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
  }

  if (title !== undefined && !title.trim()) {
    return NextResponse.json({ error: 'title cannot be empty' }, { status: 400 })
  }

  if (config?.niceToHave) {
    if (config.niceToHave.length === 0) {
      return NextResponse.json(
        { error: 'At least one scoring criterion is required' },
        { status: 400 },
      )
    }
    const weightTotal = config.niceToHave.reduce((sum, c) => sum + (c.weight ?? 0), 0)
    if (Math.abs(weightTotal - 1) > 0.01) {
      return NextResponse.json(
        { error: `Criterion weights must sum to 1.0 (got ${weightTotal.toFixed(2)})` },
        { status: 400 },
      )
    }
  }

  // Build the update payload
  const update: Record<string, unknown> = {}
  if (title) update.title = title.trim()
  if (config) update.config = config

  const { data, error } = await supabaseAdmin
    .from('jobs')
    .update(update)
    .eq('id', jobId)
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!data) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  // Bust the Next.js page cache so the detail page re-fetches fresh data
  revalidatePath(`/jobs/${jobId}`)
  revalidatePath('/')

  return NextResponse.json({ id: data.id })
}

// ── DELETE /api/jobs/[jobId] ──────────────────────────────────────────────────

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { jobId } = params

  const { error } = await supabaseAdmin
    .from('jobs')
    .delete()
    .eq('id', jobId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  revalidatePath('/')

  return new NextResponse(null, { status: 204 })
}
