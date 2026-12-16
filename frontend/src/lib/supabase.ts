import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser client uses the PUBLIC anon key only. Never put the service-role key in frontend code.
export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key) : null;
}
