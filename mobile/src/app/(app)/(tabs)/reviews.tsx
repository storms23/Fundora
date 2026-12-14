import { router } from 'expo-router';

import { BrandBar, Card, Heading, Hero, Loading, Notice, Pill, ProjectSummary, Screen, StatusPill } from '@/components/ui';
import { useAwards } from '@/hooks/use-awards';
import { MyInvitations } from '@/screens/onboarding/my-invitations';
import { useSession } from '@/hooks/use-session';
import type { Award } from '@/lib/api/schemas';
import { nextStep } from '@/lib/format/next-step';
import { awardStatus } from '@/lib/format/status';
import { shortDigest } from '@/screens/award/actions';
import { Brief } from '@/screens/projects/brief';

export default function ReviewsScreen() {
  const { user } = useSession();
  const { data, error, isPending, isRefetching, refetch } = useAwards(true);
  if (isPending) return <Loading />;

  const assigned = (data?.awards ?? []).filter((a) => a.my_roles.includes('VERIFIER'));
  // Same rule as the award's own next step, so the queue never marks an award that says "waiting".
  const waiting = assigned.filter((a) => nextStep(a).action === 'review');
  const rest = assigned.filter((a) => !waiting.includes(a));

  const card = (award: Award, needsReview: boolean) => {
    const title = user?.memberships.find((m) => m.program_id === award.program_id)?.title ?? 'Project';
    const latest = award.latest_evidence;
    const revision = latest ? `Revision ${latest.revision} · Digest ${shortDigest(latest.digest)}` : 'No evidence yet';
    return (
      <Card
        key={award.id}
        label={`${title}, ${award.recipient_username}, ${needsReview ? 'needs your review' : awardStatus(award.status).label}`}
        onPress={() => router.push(`/awards/${award.id}`)}>
        <ProjectSummary
          title={title}
          subtitle={`${award.recipient_username} · ${revision}`}
          chip={needsReview ? <Pill label="Needs your review" tone="success" /> : <StatusPill status={award.status} />}
        />
      </Card>
    );
  };

  return (
    <Screen
      top={<BrandBar name={user?.username} onAvatar={() => router.push('/account')} />}
      title="Reviews"
      refreshing={isRefetching}
      onRefresh={refetch}>
      {error ? <Notice tone="danger">{error.message}</Notice> : null}
      <MyInvitations />
      {!error ? <Brief awards={assigned} title={(id) => user?.memberships.find((m) => m.program_id === id)?.title ?? 'Project'} /> : null}
      {waiting.length ? <Heading>Evidence to check</Heading> : null}
      {!error && waiting.length === 0 ? (
        <Hero icon="reviews" tone="neutral" title="Nothing to review">
          Evidence appears here after the recipient&apos;s submission is confirmed.
        </Hero>
      ) : null}
      {waiting.map((a) => card(a, true))}
      {rest.length > 0 ? <Heading>Other assigned awards</Heading> : null}
      {rest.map((a) => card(a, false))}
    </Screen>
  );
}
