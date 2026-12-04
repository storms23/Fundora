import { sql } from "@/lib/db";
import { jsonOk } from "@/lib/http";
import { inviteStatus, requestAppUser, unauthenticated, type InviteState } from "@/lib/mobile";

export async function GET(request: Request) {
  const user = await requestAppUser(request);
  if (!user) return unauthenticated();

  const invitations = (await sql()`
    select i.id, i.program_id, p.title as program_title, i.role,
      i.expires_at, i.redeemed_by, i.proved_at, i.member_id
    from program_invite i
    join program p on p.id = i.program_id
    left join program_member m on m.id = i.member_id
    where i.redeemed_by = ${user.id}
      and (i.member_id is null or (m.user_id = ${user.id} and m.active))
    order by i.redeemed_at desc, i.id
  `) as unknown as (InviteState & { id: string; program_id: string; program_title: string; role: string })[];

  return jsonOk({ invitations: invitations.map((invite) => ({
    id: invite.id,
    program_id: invite.program_id,
    program_title: invite.program_title,
    role: invite.role,
    status: inviteStatus(invite),
  })) });
}
