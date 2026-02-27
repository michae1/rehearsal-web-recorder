import { NextRequest } from "next/server";
import { createSupabaseClient, extractBearerToken } from "./supabase";

export interface AuthUser {
  id: string;
  email?: string;
}

/**
 * Authenticates the request using the Authorization: Bearer token.
 * Returns the authed user or null if auth fails.
 */
export async function getAuthenticatedUser(
  req: NextRequest,
): Promise<AuthUser | null> {
  const token = extractBearerToken(req.headers.get("authorization"));

  // In development, fall back to a fixed user when no token is provided
  // so the app is usable before auth UI is wired up.
  if (!token) {
    if (process.env.NODE_ENV === "development") {
      return { id: "dev-user", email: "dev@localhost" };
    }
    return null;
  }

  try {
    const supabase = createSupabaseClient(token);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return { id: user.id, email: user.email };
  } catch {
    return null;
  }
}
