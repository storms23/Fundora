import { bearerToken, jsonOk } from "@/lib/http";
import { loadAppUserByAuthId } from "@/lib/awards/queries";
import { getRequestAuthUser } from "@/lib/supabase/server";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const user = await getRequestAuthUser(request);
  if (!user) {
    return jsonOk({ authenticated: false });
  }
  const native = !!bearerToken(request);
  const profile = await loadAppUserByAuthId(user.id, { allowMustChangePassword: native });
  if (!profile) return jsonOk({ authenticated: false });
  if (profile.must_change_password) {
    return jsonOk({ authenticated: false, ...(native ? { password_change_required: true } : {}) });
  }
  const db = sql();
  const memberships = (await db`
    select pm.program_id, pm.role, pm.public_wallet, p.title
    from program_member pm
    join program p on p.id = pm.program_id
    where pm.user_id = ${profile.id} and pm.active = true
  `) as unknown as { program_id: string; role: string; public_wallet: string; title: string }[];
  const canCreate = memberships.some((m) => m.role === "SPONSOR") ||
    (await db`select 1 from sponsor_grant where user_id = ${profile.id}`).length > 0;
  return jsonOk({
    authenticated: true,
    username: profile.username,
    is_staff: profile.is_staff,
    can_create_program: canCreate,
    memberships,
  });
}
