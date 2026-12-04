import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { z } from 'zod';

import { Body, Button, Heading, ListRow, Notice } from '@/components/ui';
import { useSession } from '@/hooks/use-session';
import { api } from '@/lib/api/client';

const myInvitations = z.object({
  invitations: z.array(z.object({
    id: z.guid(),
    program_id: z.guid(),
    program_title: z.string(),
    role: z.enum(['RECIPIENT', 'VERIFIER']),
    status: z.enum(['redeemed', 'awaiting_staff', 'active', 'expired']),
  })),
});

/** Server ownership lets an account resume on any phone without keeping the original invite code. */
export function MyInvitations() {
  const queryClient = useQueryClient();
  const { reload } = useSession();
  const query = useQuery({ queryKey: ['my-invitations'], queryFn: () => api('/api/v1/invites/mine', myInvitations) });
  const pending = query.data?.invitations.filter((i) => i.status !== 'active') ?? [];
  if (query.error) {
    return <Button title="Retry loading invitations" variant="secondary" onPress={() => query.refetch()} />;
  }
  if (query.isPending) return <Body muted>Checking invitations…</Body>;
  if (!pending.length) return null;

  const check = async () => {
    await Promise.all([
      query.refetch(), reload().catch(() => undefined),
      queryClient.invalidateQueries({ queryKey: ['programs'] }),
      queryClient.invalidateQueries({ queryKey: ['awards'] }),
    ]);
  };
  return (
    <>
      <Heading>Invitations</Heading>
      {pending.map((invite) => {
        if (invite.status === 'awaiting_staff') {
          return <Notice key={invite.id}>{invite.program_title} · Waiting for staff to confirm your verifier appointment.</Notice>;
        }
        const expired = invite.status === 'expired';
        return (
          <ListRow
            key={invite.id}
            icon={expired ? 'note' : 'key'}
            title={invite.program_title}
            subtitle={expired ? 'Invitation expired. Ask the sponsor for a new code.' : 'Invitation accepted. Continue wallet setup.'}
            onPress={() => router.push(expired ? '/invite/new' : `/onboarding/wallet?invite=${invite.id}`)}
          />
        );
      })}
      {pending.some((invite) => invite.status === 'awaiting_staff') ? (
        <Button title="Check appointment status" variant="secondary" loading={query.isFetching} onPress={check} />
      ) : null}
    </>
  );
}
