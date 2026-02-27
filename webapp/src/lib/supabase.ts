import { createClient, SupabaseClient } from "@supabase/supabase-js";

function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing environment variable: ${key}`);
  return value;
}

/**
 * Creates a Supabase client scoped to the authenticated user.
 * Pass the Bearer token from the Authorization request header.
 */
export function createSupabaseClient(accessToken?: string): SupabaseClient {
  const url = getRequiredEnv("SUPABASE_URL");
  const anonKey = getRequiredEnv("SUPABASE_ANON_KEY");

  return createClient(url, anonKey, {
    global: {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    },
    auth: { persistSession: false },
  });
}

/**
 * Creates an admin Supabase client using the service role key (bypasses RLS).
 * Only use server-side where the service role key is available.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  const url = getRequiredEnv("SUPABASE_URL");
  // Fall back to anon key when service role key is not configured.
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    getRequiredEnv("SUPABASE_ANON_KEY");
  return createClient(url, key, { auth: { persistSession: false } });
}

/**
 * Extracts the Bearer token from the Authorization header value.
 * Returns undefined if the header is missing or malformed.
 */
export function extractBearerToken(
  authorizationHeader: string | null,
): string | undefined {
  if (!authorizationHeader?.startsWith("Bearer ")) return undefined;
  return authorizationHeader.slice(7);
}
