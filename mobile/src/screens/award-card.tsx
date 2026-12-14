import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Avatar, Card, Pill, StatusPill } from '@/components/ui';
import { Type, useTheme } from '@/constants/theme';
import type { Award } from '@/lib/api/schemas';
import { nextStep } from '@/lib/format/next-step';
import { awardStatus } from '@/lib/format/status';

const stages = ['FUNDED', 'SUBMITTED', 'APPROVED', 'PAID'];

export function AwardCard({ award, subtitle, amount }: { award: Award; subtitle: string; amount?: string }) {
  const theme = useTheme();
  const held = award.sponsor_hold || award.verifier_hold;
  const pending = award.unresolved_operation;
  const stage = stages.indexOf(award.status);
  const status = awardStatus(award.status).label;
  const hint = pending ? 'Check the open transaction' : nextStep(award).text;
  return (
    <Card label={[subtitle, amount, status, held && 'On hold', hint].filter(Boolean).join('. ')}
      onPress={() => router.push(`/awards/${award.id}`)}>
      <View style={styles.row}>
        <Avatar name={subtitle} size={44} />
        <View style={styles.name}>
          <Text style={[Type.body, { color: theme.text, fontWeight: '700' }]}>{subtitle}</Text>
          {amount ? <Text style={[Type.label, { color: theme.textSecondary }]}>{amount}</Text> : null}
        </View>
        <Icon name="next" color={theme.textSecondary} />
      </View>
      {stage >= 0 && !!award.last_confirmed_ledger ? (
        <View style={styles.track}>
          {stages.map((name, i) => (
            <View key={name} style={[styles.segment, { backgroundColor: i <= stage ? theme.accent : theme.line }]} />
          ))}
        </View>
      ) : null}
      <View style={styles.row}>
        <StatusPill status={award.status} />
        {held ? <Pill label="On hold" tone="warning" /> : null}
        {pending ? <Pill label="Pending" tone="warning" /> : null}
      </View>
      <Text style={[Type.label, { color: theme.textSecondary }]}>{hint}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  name: { flex: 1, gap: 2 },
  track: { flexDirection: 'row', gap: 4 },
  segment: { height: 4, borderRadius: 2, flex: 1 },
});
