import { createClient } from "@supabase/supabase-js";

// Hardcoded defaults — live Supabase project for ID storage
const DEFAULT_SUPABASE_URL = "https://jugsqzokpyyfwiectxyg.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp1Z3Nxem9rcHl5ZndpZWN0eHlnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNTk4MDcsImV4cCI6MjExMTkzNTgwN30.QfDigBaZYrtF8Hi9dq-pzm3utzP6jEWyQ1BYqVOz-ZA";

// Service role key for admin operations
export const SUPABASE_SERVICE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp1Z3Nxem9rcHl5ZndpZWN0eHlnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NjM1OTgwNywiZXhwIjoyMTExOTM1ODA3fQ.dJqKGyK9XPb07_BLfq6ZKviZXNwPYzzp2MNVxItHwIo";

function getSafeSupabaseUrl(): string {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl) && !/placeholder|your_supabase|example/i.test(envUrl)) {
    try {
      new URL(envUrl);
      return envUrl;
    } catch {
      // ignore
    }
  }
  return DEFAULT_SUPABASE_URL;
}

function getSafeSupabaseAnonKey(): string {
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();
  if (envKey && envKey.length > 20 && !/placeholder|your_/i.test(envKey)) {
    return envKey;
  }
  return DEFAULT_SUPABASE_ANON_KEY;
}

export const supabase = createClient(getSafeSupabaseUrl(), getSafeSupabaseAnonKey(), {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
