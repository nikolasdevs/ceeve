# Ceeve — Setup Guide

Follow these steps once to get Ceeve running locally. Should take about 10 minutes.

---

## 1. Prerequisites

- Node.js 18 or later
- A [Supabase](https://supabase.com) account (free tier is fine)
- An [Anthropic](https://console.anthropic.com) API key

---

## 2. Install dependencies

```bash
cd ceeve
npm install
```

---

## 3. Configure environment variables

Your `.env.local` file should already have the Supabase URL and keys.
Make sure it contains **all four** of these variables:

```
ANTHROPIC_API_KEY=sk-ant-...

NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

To find your Supabase keys: Dashboard → Settings → API.
- **URL** → Project URL
- **Publishable key** → `anon` / `public` key
- **Service role key** → `service_role` key (keep this secret — server-side only)

---

## 4. Run the database schema

1. Open your Supabase project → SQL Editor → New query
2. Copy the entire contents of `supabase/schema.sql`
3. Paste it into the editor and click **Run**

This creates three tables (`jobs`, `runs`, `candidates`) and the required indexes.
It is safe to run more than once (`create table if not exists`).

---

## 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 6. Verify the connection

1. Click **New job** and create a test job with one criterion
2. Check your Supabase Dashboard → Table Editor → `jobs` — you should see the new row

If the row appears, everything is wired up correctly.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Failed to create job" | Missing or wrong `SUPABASE_SERVICE_ROLE_KEY` | Paste the service role key from Supabase Settings → API |
| "Run not found" on results page | Schema not applied | Re-run `schema.sql` in the SQL editor |
| Scoring never completes | Missing `ANTHROPIC_API_KEY` | Add the key to `.env.local` and restart the dev server |
| PDF shows no text | Image-only PDF (scanned) | Use a PDF with selectable text, or a DOCX |
| Candidate stuck at PENDING | Server restarted mid-run | Re-screen the same files — runs are cheap |

---

## Environment variables reference

| Variable | Where used | Required |
|---|---|---|
| `ANTHROPIC_API_KEY` | Server — LLM scoring | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Client + Server | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Client + Server (SSR client) | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only — bypasses RLS | Yes |

> **Security**: Never commit `.env.local` to git. The `.gitignore` already excludes it.
