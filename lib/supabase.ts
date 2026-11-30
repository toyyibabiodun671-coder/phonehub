// lib/supabase.ts
// Connector: This ONE file connects the whole PhoneHub app to Supabase.
// FIXED: Use browser client from @supabase/ssr so session is saved in COOKIES,
// not localStorage. Middleware reads cookies — if we use localStorage, middleware
// never sees you as logged in and loops login -> dashboard -> login.

import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars. Check .env.local has NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);