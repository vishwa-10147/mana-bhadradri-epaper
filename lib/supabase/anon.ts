import { createClient } from "@supabase/supabase-js";

// Reader-side client: never sends the admin's login cookie, so row level security
// shows exactly what the public may see (published issues only), even to a logged-in admin.
export const anon = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
