import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Tap } from '@/components/ui';
import { Radius, Type, useTheme } from '@/constants/theme';
import type { Award } from '@/lib/api/schemas';
import { formatDeadline } from '@/lib/format/date';
import { attentionQueue } from './priority';
import { useWatches } from '@/hooks/use-awards';

export function Brief({ awards, title }: { awards: Award[]; title: (id: string) => string }) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const { ids } = useWatches();
  const queue = attentionQueue(awards, undefined, ids);
  if (!queue.length) return null;
  const more = queue.length > 2;
  return (
    <View style={[styles.panel, { backgroundColor: theme.cardFallback, experimental_backgroundImage: theme.cardGradient }]}>
      <View style={styles.row}>
        <View style={[styles.beacon, { backgroundColor: theme.primary }]}>
          <Icon name="reviews" color={theme.onPrimary} size={19} />
        </View>
        <Text accessibilityRole="header" style={[Type.section, styles.flex, { color: theme.onDark }]}>Your brief</Text>
        {queue.length ? <Text style={[Type.label, { color: theme.quietDark }]}>{queue.length} to track</Text> : null}
      </View>
      {queue.slice(0, expanded ? queue.length : 2).map(({ award, title: task, deadline }) => (
        <Tap key={award.id} style={[styles.item, styles.row, { borderTopColor: theme.cardLine }]}
          onPress={() => router.push(`/awards/${award.id}`)}>
          <View style={styles.flex}>
            <Text accessibilityLiveRegion="polite" style={[Type.body, { color: theme.primary, fontWeight: '700' }]}>{task}</Text>
            <Text style={[Type.label, { color: theme.onDark }]}>
              {ids.includes(award.id) ? 'Watching / ' : ''}{title(award.program_id)}{award.my_roles.includes('RECIPIENT') ? '' : ' · ' + award.recipient_username}
            </Text>
            {deadline ? <Text style={[Type.meta, { color: theme.quietDark }]}>{formatDeadline(deadline)}</Text> : null}
          </View>
          <Icon name="forward" color={theme.onDark} />
        </Tap>
      ))}
      {more ? (
        <Tap accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
          style={[styles.more, { borderTopColor: theme.cardLine }]}>
          <Text style={[Type.label, { color: theme.onDark }]}>{expanded ? 'Show fewer' : `Show all ${queue.length}`}</Text>
        </Tap>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 6, borderRadius: Radius.card, overflow: 'hidden' },
  beacon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', paddingBottom: 14 },
  flex: { flex: 1, gap: 4 },
  item: { borderTopWidth: 1, paddingTop: 14 },
  more: { minHeight: 48, justifyContent: 'center', borderTopWidth: 1 },
});
