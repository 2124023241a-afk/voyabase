import { createClient } from "@supabase/supabase-js";

export interface AuthedUser {
  id: string;
  email?: string;
}

export async function getAuthedUser(
  request: Request,
): Promise<AuthedUser | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  const token = request.headers
    .get("authorization")
    ?.replace(/^Bearer\s+/i, "");
  if (!token) return null;

  const admin = createClient(url, serviceKey);
  const {
    data: { user },
    error,
  } = await admin.auth.getUser(token);
  if (error || !user) return null;

  return {
    id: user.id,
    email: user.email ?? undefined,
  };
}
