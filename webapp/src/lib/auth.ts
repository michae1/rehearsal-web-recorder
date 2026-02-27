import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";

export interface AuthUser {
  id: string;
  email?: string;
}

/**
 * Authenticates the request using the Supabase session cookie.
 * Returns the authed user or null if auth fails.
 */
export async function getAuthenticatedUser(
  req: NextRequest,
): Promise<AuthUser | null> {
  const supabase = createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll() {
          // Cannot mutate cookies from an API route request object — safe to ignore.
        },
      },
    },
  );

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;
  return { id: user.id, email: user.email ?? undefined };
}
