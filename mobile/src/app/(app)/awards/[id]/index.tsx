import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Heading, Loading, Notice, Screen } from '@/components/ui';
import { useAward } from '@/hooks/use-awards';
import { formatDeadline } from '@/lib/format/date';
import { nextStep, type ChainAction } from '@/lib/format/next-step';
import { remindBefore } from '@/lib/reminders';
import { allowedActions } from '@/screens/award/actions';
import { BackLink, EvidenceCard, LoadFailed } from '@/screens/award/parts';
import { Cases, Notes, Transactions, useAwardCases } from '@/screens/award/records';
import { AwardGuide } from '@/screens/award/guide';
import { Overview, Terms } from '@/screens/award/overview';
import { useWalletAddress } from '@/screens/wallet-card';

/** `chain`: needs a signature from the viewer's award wallet. */
type Action = { title: string; run: () => void; chain?: boolean };
const when = (offer: boolean, title: string, run: () => void, chain?: boolean): Action[] =>
  offer ? [{ title, run, chain }] : [];

export default function AwardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { data, dataUpdatedAt, error, isPending, isRefetching, refetch } = useAward(id);
  const wallet = useWalletAddress();
  const cases = useAwardCases(id);
  const [showTerms, setShowTerms] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  if (isPending) return <Loading />;
  if (!data) return <LoadFailed error={error} retry={refetch} />;

  const { award, program, evidence, notes } = data;
  const { status } = award;
  const can = allowedActions(data);
  const isRecipient = award.my_roles.includes('RECIPIENT');
  const isVerifier = award.my_roles.includes('VERIFIER');
  const myWallet = (
    award.my_roles.includes('SPONSOR') ? award.sponsor_member : isVerifier ? award.verifier_member : award.recipient_member
  ).public_wallet;
  const mismatch = !wallet.isPending && wallet.data !== myWallet;
  const waiting = isVerifier && !!award.last_confirmed_ledger && status === 'FUNDED';
  const changes = can.addEvidence && !!award.changes_requested;
  const wantsEvidence = status === 'FUNDED' || !!award.changes_requested;
  const canDeploy = !!process.env.EXPO_PUBLIC_AWARD_WASM_HASH;
  const askedRefund = cases.data?.some((c) => c.kind === 'REFUND_ESCALATION' && c.status !== 'RESOLVED');

  // Refreshes the award, its cases and its transactions, which share the key prefix.
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['award', id] });
  const restore = () => router.push({ pathname: '/onboarding/restore', params: { wallet: myWallet } });
  const sign = (action?: ChainAction) => () =>
    router.push({ pathname: '/awards/[id]/sign', params: action ? { id, action } : { id } });
  const note = (action: string) => () => router.push({ pathname: '/awards/[id]/review', params: { id, action } });
  const addEvidence = () => router.push(`/awards/${id}/evidence/new`);
  const holds = () => router.push(`/awards/${id}/holds`);
  const held = award.sponsor_hold || award.verifier_hold;

  // In priority order: the first one the viewer can take is the pinned primary button.
  const nextUp = [
    ...when(can.refund, 'Check refund', () => router.push(`/awards/${id}/refund`), true),
    ...when(can.deploy && canDeploy, 'Review deployment', sign('DEPLOY'), true),
    ...when(can.pay, 'Release payment', sign('PAY'), true),
    ...when(can.hold && held, 'Manage holds', holds, true),
    ...when(can.fund, 'Fund award', sign('FUND'), true),
    ...when(can.submit, 'Review submission', sign('SUBMIT'), true),
    ...when(can.addEvidence && wantsEvidence, changes ? 'Add new revision' : 'Add evidence', addEvidence),
    ...when(can.approve && !award.changes_requested, 'Check the source', note('APPROVE'), true),
    ...when(can.cancel && !can.fund, 'Cancel unfunded award', sign('CANCEL'), true),
    ...when(can.reopen && status === 'REJECTED', 'Reopen review', note('REOPEN'), true),
    ...when(can.dispute && status === 'REJECTED', 'Raise a dispute', note('DISPUTE')),
  ];
  const also = [
    ...when(can.addEvidence && !wantsEvidence, 'Add a new evidence revision', addEvidence),
    ...when(can.approve && !!award.changes_requested, 'Check the source', note('APPROVE'), true),
    ...when(can.requestChanges, 'Request a correction', note('REQUEST_CHANGES')),
    ...when(can.reject, 'Reject revision', note('REJECT'), true),
    ...when(can.reopen && status !== 'REJECTED', 'Reopen review', note('REOPEN'), true),
    ...when(can.dispute && status !== 'REJECTED', 'Raise a dispute', note('DISPUTE')),
    ...when(can.hold && !held, 'Manage holds', holds, true),
    ...when(can.replaceVerifier, 'Replace verifier', () => router.push(`/awards/${id}/verifier`), true),
    ...when(can.cancel && can.fund, 'Cancel unfunded award', sign('CANCEL'), true),
    ...when(can.refundQuestion && !askedRefund, 'Ask support about the refund', note('REFUND_ESCALATION')),
  ];

  const usable = (action: Action) => !(action.chain && mismatch);
  const blockedByWallet = mismatch && [...nextUp, ...also].some((a) => a.chain);
  const resumable = award.unresolved_operation && !!award.my_open_operation;
  const finished = ['PAID', 'REFUNDED', 'CANCELLED'].includes(status);
  const [first, ...later] = nextUp.filter(usable);
  const primary: Action | undefined = resumable
    ? { title: 'Check transaction', run: sign() }
    : (first ??
      (blockedByWallet ? { title: 'Restore award wallet', run: restore } : finished ? undefined : { title: 'Check again', run: refresh }));
  const others = [...(resumable && first ? [first] : []), ...later, ...also.filter(usable)];

  const text = resumable
    ? 'Your transaction is not confirmed yet. Check it before starting another.'
    : !award.last_confirmed_ledger && award.my_roles.includes('SPONSOR') && !award.unresolved_operation && !can.deploy
      ? 'The claim cutoff has passed, so this draft can no longer be deployed.'
      : nextStep(award).text;

  const reminder =
    isRecipient && (status === 'FUNDED' || status === 'SUBMITTED')
      ? { label: 'submission', deadline: program.claim_deadline }
      : isVerifier && status === 'SUBMITTED'
        ? { label: 'review', deadline: program.review_deadline }
        : award.my_roles.includes('SPONSOR') && !finished && award.last_confirmed_ledger && status !== 'CREATED'
          ? { label: 'payout', deadline: program.payout_deadline }
          : null;
  const remind = async () => {
    if (!reminder) return;
    setMessage(null);
    try {
      const at = await remindBefore(id, reminder.label, `Fundora - ${reminder.label} deadline`, reminder.deadline);
      setMessage({ tone: 'success', text: `Reminder set for ${formatDeadline(at.toISOString())}.` });
    } catch (e) {
      setMessage({ tone: 'danger', text: e instanceof Error ? e.message : 'Could not set the reminder.' });
    }
  };

  return (
    <Screen
      header
      refreshing={isRefetching}
      onRefresh={refresh}
      footer={
        <>
          {primary ? <Button title={primary.title} arrow onPress={primary.run} /> : null}
          <BackLink />
        </>
      }>
      <Stack.Screen options={{ title: program.title }} />
      <Overview data={data} can={can} waiting={waiting} />
      {mismatch && blockedByWallet ? (
        <Notice tone="warning">
          Signing needs your award wallet {myWallet}
          {wallet.data ? `, but this phone's wallet is ${wallet.data}` : ', and this phone has no wallet'}. Restore the enrolled wallet to sign.
        </Notice>
      ) : null}
      {error ? <Notice tone="danger">{error.message}</Notice> : null}

      <AwardGuide key={id} data={data} text={text} />
      {reminder && Date.parse(reminder.deadline) > dataUpdatedAt + 86_400_000 ? (
        <Button title={'Remind me 24h before ' + reminder.label} variant="secondary" onPress={remind} />
      ) : null}
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      <Heading>Completion requirement</Heading>
      <Body>{program.requirements_text}</Body>
      <Button title={showTerms ? 'Hide award terms' : 'View wallets, deadlines and holds'} variant="secondary" onPress={() => setShowTerms(!showTerms)} />
      {showTerms ? <Terms data={data} /> : null}

      <Heading>Evidence</Heading>
      {evidence.length === 0 ? <Notice>No evidence uploaded yet.</Notice> : null}
      {evidence.map((version) => (
        <EvidenceCard key={version.id} version={version} />
      ))}

      <Notes notes={notes} />
      <Cases awardId={id} />
      <Transactions awardId={id} roles={award.my_roles} />

      {others.length ? <Heading>More actions</Heading> : null}
      {others.map((action) => (
        <Button key={action.title} title={action.title} variant="secondary" onPress={action.run} />
      ))}
      {can.deploy && !canDeploy ? <Notice tone="warning">Deployment needs an Android build with the approved contract code.</Notice> : null}
      {award.contract_id && award.my_roles.length > 0 && !award.unresolved_operation && !mismatch ? (
        <Button title="Extend contract storage" variant="secondary" onPress={sign('EXTEND_TTL')} />
      ) : null}
    </Screen>
  );
}
