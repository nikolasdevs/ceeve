import Link from 'next/link'
import { Nav } from '@/components/layout/Nav'
import { Button } from '@/components/ui/Button'
import { supabaseAdmin } from '@/lib/supabase-server'
import type { JobRow, RunRow } from '@/types'

// Each job card shows title + stats from its most recent run
interface JobWithRun extends JobRow {
  latestRun?: RunRow & { candidate_count: number; top_score: number | null }
}

async function getJobs(): Promise<JobWithRun[]> {
  const { data: jobs } = await supabaseAdmin
    .from('jobs')
    .select('*')
    .order('created_at', { ascending: false })

  if (!jobs?.length) return []

  // Fetch latest run + candidate stats for each job
  const enriched = await Promise.all(
    jobs.map(async (job) => {
      const { data: runs } = await supabaseAdmin
        .from('runs')
        .select('*')
        .eq('job_id', job.id)
        .order('created_at', { ascending: false })
        .limit(1)

      const latestRun = runs?.[0]
      if (!latestRun) return job

      const { count } = await supabaseAdmin
        .from('candidates')
        .select('*', { count: 'exact', head: true })
        .eq('run_id', latestRun.id)

      const { data: topScore } = await supabaseAdmin
        .from('candidates')
        .select('overall_score')
        .eq('run_id', latestRun.id)
        .eq('status', 'SCORED')
        .order('overall_score', { ascending: false })
        .limit(1)
        .single()

      return {
        ...job,
        latestRun: {
          ...latestRun,
          candidate_count: count ?? 0,
          top_score: topScore?.overall_score ?? null,
        },
      }
    }),
  )

  return enriched
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="w-10 h-10 rounded-card bg-surface border border-rule flex items-center justify-center">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="14" height="14" rx="2" stroke="#B0B0BA" strokeWidth="1.3" />
          <path d="M6 9h6M9 6v6" stroke="#B0B0BA" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-ink">No jobs yet</p>
        <p className="text-xs text-ink-3 mt-1 max-w-[220px] leading-relaxed">
          Create your first job to start screening CVs.
        </p>
      </div>
      <Link href="/jobs/new">
        <Button variant="primary" size="sm">Create a job</Button>
      </Link>
    </div>
  )
}

function JobCard({ job }: { job: JobWithRun }) {
  const run = job.latestRun
  const date = run
    ? new Date(run.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null

  return (
    <Link href={`/jobs/${job.id}`} className="block group outline-none">
      <div className="bg-white border border-rule rounded-card px-5 py-4 transition-colors hover:border-ink-4 group-focus-visible:ring-2 group-focus-visible:ring-purple-700">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">{job.title}</p>
            <p className="text-xs text-ink-3 mt-0.5">
              {job.config.niceToHave.length} criteria · {job.config.mustHave.length} must-have rule{job.config.mustHave.length !== 1 ? 's' : ''}
            </p>
          </div>
          {run && (
            <div className="flex items-center gap-6 flex-shrink-0">
              <div className="text-right">
                <p className="text-2xs uppercase tracking-[0.07em] text-ink-4 font-medium mb-0.5">Last run</p>
                <p className="font-mono text-xs text-ink-2">{date}</p>
              </div>
              <div className="text-right">
                <p className="text-2xs uppercase tracking-[0.07em] text-ink-4 font-medium mb-0.5">Candidates</p>
                <p className="font-mono text-xs text-ink-2">{run.candidate_count}</p>
              </div>
              {run.top_score != null && (
                <div className="text-right">
                  <p className="text-2xs uppercase tracking-[0.07em] text-ink-4 font-medium mb-0.5">Top score</p>
                  <p className="font-mono text-xs font-medium text-purple-800">{run.top_score.toFixed(1)}</p>
                </div>
              )}
            </div>
          )}
          {!run && (
            <p className="text-xs text-ink-4 flex-shrink-0">No runs yet</p>
          )}
        </div>
      </div>
    </Link>
  )
}

export default async function DashboardPage() {
  const jobs = await getJobs()

  return (
    <div className="min-h-screen bg-surface">
      <Nav />
      <main className="max-w-content mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl font-medium tracking-tight text-ink">Jobs</h1>
          <Link href="/jobs/new">
            <Button variant="primary">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              New job
            </Button>
          </Link>
        </div>

        {jobs.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col gap-2">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
