import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { Icon } from '@/components/icon';
import { Body, Tap } from '@/components/ui';
import { Radius, Type, useTheme } from '@/constants/theme';
import { api } from '@/lib/api/client';
import { useWatches } from '@/hooks/use-awards';
import type { AwardDetail } from '@/lib/api/schemas';
import { formatDeadline } from '@/lib/format/date';

const questions = [
  ['next', 'What’s next?'],
  ['timing', 'Deadlines'],
  ['safety', 'Safety'],
] as const;
type Topic = typeof questions[number][0];
const response = z.object({ explanation: z.string().max(1200).nullable() });

export function AwardGuide({ data, text }: { data: AwardDetail; text: string }) {
  const theme = useTheme();
  const [topic, setTopic] = useState<Topic | null>(null);
  const { award, program } = data;
  const { ids, toggle } = useWatches();
  const watching = ids.includes(award.id);
  const guide = useQuery({
    queryKey: ['guide', award.id, topic, award.status, award.last_confirmed_ledger,
      award.evidence_revision, award.changes_requested, award.sponsor_hold, award.verifier_hold,
      award.unresolved_operation, award.verifier_sync_required, award.my_roles],
    enabled: !!topic,
    retry: false,
    staleTime: 300_000,
    refetchOnWindowFocus: false,
    queryFn: () => api('/api/v1/guide', response, { method: 'POST', body: { award_id: award.id, topic } }),
  });
  const answer = guide.data?.explanation;
  return (
    <View style={[styles.panel, { backgroundColor: theme.accentSoft }]}>
      <View style={styles.row}>
        <Icon name="reviews" color={theme.accent} />
        <Text accessibilityRole="header" style={[Type.section, { color: theme.accent }]}>Fundora Guide</Text>
      </View>
      <Body>{text}</Body>
      <Tap style={styles.row} accessibilityRole="switch" accessibilityState={{ checked: watching }}
        onPress={() => toggle(award.id)}>
        <Icon name={watching ? 'check' : 'circle'} color={theme.accent} />
        <View style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
          <Text style={[Type.label, { color: theme.text }]}>{watching ? 'Watching this award' : 'Watch award'}</Text>
          <Text style={[Type.meta, { color: theme.textSecondary }]}>{watching ? 'Checks every minute while your brief is open.' : 'Pin to your brief until sign-out.'}</Text>
        </View>
      </Tap>
      <View style={styles.row}>
        {questions.map(([id, label]) => (
          <Tap key={id} accessibilityState={{ expanded: topic === id }}
            style={[styles.topic, { backgroundColor: topic === id ? theme.accent : theme.surface }]}
            onPress={() => setTopic(topic === id ? null : id)}>
            <Text style={[Type.label, { color: topic === id ? theme.onAccent : theme.text }]}>{label}</Text>
          </Tap>
        ))}
      </View>
      {topic ? (
        <View accessibilityLiveRegion="polite" style={[styles.answer, { borderTopColor: theme.line }]}>
          {topic === 'timing' ? (
            <View style={{ gap: 6 }}>
              <Body>Submit by {formatDeadline(program.claim_deadline)}</Body>
              <Body>Review by {formatDeadline(program.review_deadline)}</Body>
              <Body>Pay by {formatDeadline(program.payout_deadline)}</Body>
            </View>
          ) : null}
          {answer ? <Body>{answer}</Body> : topic === 'safety' ? (
            <Body>Compare the enrolled wallet, amount and network with the preview. Keep your recovery words private.</Body>
          ) : topic === 'next' ? (
            <Body>{award.unresolved_operation
              ? 'Check the existing transaction in Activity. A timeout can still end in confirmation.'
              : 'The recipient submits evidence, the verifier checks it against the original record, and the sponsor signs the release. Only a confirmed transfer completes payment.'}</Body>
          ) : null}
          <Text style={[Type.meta, { color: theme.textSecondary }]}>
            {guide.isFetching ? 'Checking guidance…' : answer ? 'AI-selected guidance' : 'Built-in guidance'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 16, borderRadius: Radius.card, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  topic: { paddingHorizontal: 12, minHeight: 48, borderRadius: 24, justifyContent: 'center' },
  answer: { borderTopWidth: 1, paddingTop: 12, gap: 8 },
});
