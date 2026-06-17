import { createClient } from '@supabase/supabase-js'

// Pass cache: 'no-store' on every fetch so Next.js 14's fetch cache never
// serves stale Supabase responses in Route Handlers.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: { persistSession: false },
    global: {
      fetch: (url, options = {}) =>
        fetch(url, { ...options, cache: 'no-store' }),
    },
  },
)
