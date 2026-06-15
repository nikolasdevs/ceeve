import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Nav } from '@/components/layout/Nav'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { JobActions } from '@/components/features/JobActions'
import { supabaseAdmin } from '@/lib/supabase-server'
import type { JobRow, RunRow } from '@/types'

async function getJob(jobId: string): Promise<JobRow | null> {
  const { data } = await supabaseAdmin.from('jobs').select('*').eq('id', jobId).single()
  return data ?? null
}

async function getRuns(jobId: string): Promise<RunRow[]> {
  const { data } = await supabaseAdmin
    .from('runs')
    .select('*')
    .eq('job_id', jobId)
    .order('created_at', { ascending: false })
  return data ?? []
}

function RunStatusBadge({ status }: { status: string }) {
  const map: Record<string, Parameters<typeof Badge>[0]['variant']> = {
    COMPLETE: 'scored',
    SCORING: 'pending',
    PENDING: 'pending',
    ERROR: 'error',
  }
  return <Badge variant={map[status] ?? 'pending'} label={status} />
}

interface PageProps {
  params: { jobId: string }
}

export default async function JobDetailPage({ params }: PageProps) {
  const [job, runs] = await Promise.all([
    getJob(params.jobId),
    getRuns(params.jobId),
  ])

  if (!job) notFound()

  return (
    <div className="min-h-screen bg-surface">
      <Nav />
      <main className="max-w-content mx-auto px-6 py-10">
        <Breadcrumb
          items={[
            { label: 'Jobs', href: '/' },
            { label: job.title },
          ]}
        />

        {/* Job header */}
        <div className="flex items-start justify-between gap-6 mt-6 mb-8">
          <div>
            <h1 className="text-xl font-medium tracking-tight text-ink">{job.title}</h1>
            <p className="text-xs text-ink-3 mt-1">
              {job.config.niceToHave.length} scoring criteria ·{' '}
              {job.config.mustHave.length} must-have rule{job.config.mustHave.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <JobActions jobId={job.id} />
            <Link href={`/jobs/${job.id}/screen`}>
              <Button variant="primary">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Screen CVs
              </Button>
            </Link>
          </div>
        </div>

        {/* Criteria summary */}
        <section className="mb-8">
          <h2 className="text-xs font-medium uppercase tracking-[0.07em] text-ink-3 mb-3">
            Scoring criteria
          </h2>
          <div className="bg-white border border-rule rounded-card divide-y divide-rule">
            {job.config.niceToHave.map((n) => (
              <div key={n.criterion} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-ink">{n.criterion}</span>
                <span className="font-mono text-xs text-ink-3">
                  {Math.round(n.weight * 100)}%
                </span>
              </div>
            ))}
          </div>

          {job.config.mustHave.length > 0 && (
            <>
              <h2 className="text-xs font-medium uppercase tracking-[0.07em] text-ink-3 mt-5 mb-3">
                Must-have rules
              </h2>
              <div className="bg-white border border-rule rounded-card divide-y divide-rule">
                {job.config.mustHave.map((rule, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-2xs font-mono bg-surface border border-rule text-ink-3">
                      {rule.type}
                    </span>
                    <span className="text-sm text-ink font-mono">
                      {'keywords' in rule
                        ? rule.keywords.join(' or ')
                        : 'value' in rule
                        ? `${rule.value} years`
                        : 'pattern' in rule
                        ? rule.pattern
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Run history */}
        <section>
          <h2 className="text-xs font-medium uppercase tracking-[0.07em] text-ink-3 mb-3">
            Run history
          </h2>

          {runs.length === 0 ? (
            <div className="bg-white border border-rule rounded-card px-5 py-8 text-center">
              <p className="text-sm text-ink-3">No runs yet.</p>
              <p className="text-xs text-ink-4 mt-1">
                Upload CVs to screen them against this job.
              </p>
            </div>
          ) : (
            <div className="rounded-card border border-rule overflow-hidden">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="text-left text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 px-4 py-[9px] bg-surface border-b border-rule">
                      Date
                    </th>
                    <th className="text-left text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 px-4 py-[9px] bg-surface border-b border-rule">
                      Status
                    </th>
                    <th className="text-left text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 px-4 py-[9px] bg-surface border-b border-rule">
                      Run ID
                    </th>
                    <th className="text-left text-2xs font-medium uppercase tracking-[0.07em] text-ink-3 px-4 py-[9px] bg-surface border-b border-rule w-24" />
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-4 py-[11px] border-b border-rule text-sm text-ink-2 font-mono">
                        {new Date(run.created_at).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-[11px] border-b border-rule">
                        <RunStatusBadge status={run.status} />
                      </td>
                      <td className="px-4 py-[11px] border-b border-rule font-mono text-xs text-ink-4">
                        {run.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-[11px] border-b border-rule text-right">
                        {(run.status === 'COMPLETE' || run.status === 'SCORING' || run.status === 'PENDING') && (
                          <Link
                            href={`/jobs/${job.id}/results/${run.id}`}
                            className="text-xs text-purple-800 hover:underline font-medium outline-none focus-visible:underline"
                          >
                            {run.status === 'COMPLETE' ? 'View results' : 'View progress'}
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
