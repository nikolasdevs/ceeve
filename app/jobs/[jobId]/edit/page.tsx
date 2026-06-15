"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Nav } from "@/components/layout/Nav";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CriteriaBuilder } from "@/components/features/CriteriaBuilder";
import type { JobConfig, MustHaveRule, NiceToHave } from "@/types";

interface PageProps {
  params: { jobId: string };
}

function isValidWeight(niceToHave: NiceToHave[]): boolean {
  if (niceToHave.length === 0) return false;
  const total = niceToHave.reduce((sum, n) => sum + n.weight, 0);
  return Math.abs(total - 1) < 0.001;
}

export default function EditJobPage({ params }: PageProps) {
  const { jobId } = params;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Form state
  const [title, setTitle] = useState("");
  const [mustHave, setMustHave] = useState<MustHaveRule[]>([]);
  const [niceToHave, setNiceToHave] = useState<NiceToHave[]>([]);

  // Loading / error state
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Fetch current job data to pre-populate the form
  useEffect(() => {
    async function loadJob() {
      try {
        const res = await fetch(`/api/jobs/${jobId}`);
        if (!res.ok) throw new Error("Job not found");
        const job: { title: string; config: JobConfig } = await res.json();
        setTitle(job.title);
        setMustHave(job.config.mustHave ?? []);
        setNiceToHave(job.config.niceToHave ?? []);
      } catch (err) {
        setFetchError(
          err instanceof Error ? err.message : "Failed to load job",
        );
      } finally {
        setLoading(false);
      }
    }
    loadJob();
  }, [jobId]);

  const canSave =
    !loading &&
    title.trim().length > 0 &&
    niceToHave.every((n) => n.criterion.trim().length > 0) &&
    isValidWeight(niceToHave);

  function handleSave() {
    if (!canSave) return;
    setSaveError(null);

    startTransition(async () => {
      try {
        const res = await fetch(`/api/jobs/${jobId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            config: { mustHave, niceToHave },
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Failed to save changes");
        }

        // revalidatePath called server-side in PUT handler — just navigate
        router.push(`/jobs/${jobId}`);
      } catch (err) {
        setSaveError(
          err instanceof Error ? err.message : "Something went wrong",
        );
      }
    });
  }

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-surface">
        <Nav />
        <main className="max-w-[640px] mx-auto px-6 py-10">
          <div className="h-3 w-40 bg-rule rounded animate-pulse mb-10" />
          <div className="flex flex-col gap-4">
            <div className="h-10 bg-white border border-rule rounded-input animate-pulse" />
            <div className="h-32 bg-white border border-rule rounded-card animate-pulse" />
          </div>
        </main>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="min-h-screen bg-surface">
        <Nav />
        <main className="max-w-[640px] mx-auto px-6 py-10">
          <p className="text-sm text-fail-text">{fetchError}</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <Nav />
      <main className="max-w-[640px] mx-auto px-6 py-10">
        <Breadcrumb
          items={[
            { label: "Jobs", href: "/" },
            { label: title || "Job", href: `/jobs/${jobId}` },
            { label: "Edit" },
          ]}
        />

        <h1 className="text-xl font-medium tracking-tight text-ink mt-6 mb-8">
          Edit job
        </h1>

        <div className="flex flex-col gap-8">
          <Input
            label="Job title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Job title"
            maxLength={120}
            autoFocus
          />

          <CriteriaBuilder
            mustHave={mustHave}
            niceToHave={niceToHave}
            onMustHaveChange={setMustHave}
            onNiceToHaveChange={setNiceToHave}
          />

          {niceToHave.length > 0 && !isValidWeight(niceToHave) && (
            <p className="text-xs text-fail-text">
              Scoring weights must sum to 1.0 before you can save.
            </p>
          )}

          {saveError && <p className="text-xs text-fail-text">{saveError}</p>}

          <div className="flex items-center justify-between pt-2 border-t border-rule">
            <Button
              variant="secondary"
              onClick={() => router.push(`/jobs/${jobId}`)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!canSave || isPending}
            >
              {isPending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
