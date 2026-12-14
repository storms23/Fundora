import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BrandBar, Field, Loading, Notice, Screen, Tap } from '@/components/ui';
import { Type, useTheme } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import { actionName } from '@/screens/projects/labels';
import { ActivityRow } from '@/screens/projects/parts';
import { useActivity } from '@/screens/projects/queries';

export default function ActivityScreen() {
  const { user } = useSession();
  const { data, error, isPending, isRefetching, refetch } = useActivity();
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'chain' | 'review'>('all');
  if (isPending) return <Loading />;

  const query = search.trim().toLocaleLowerCase();
  const items = (data?.items ?? []).filter((item) =>
    (filter === 'all' || item.kind === filter) &&
    `${item.award_title} ${actionName(item.action, item.kind)} ${item.status}`.toLocaleLowerCase().includes(query));
  const groups = new Map<string, typeof items>();
  for (const item of items) {
    const date = new Date(item.at);
    const month = Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    groups.set(month, [...(groups.get(month) ?? []), item]);
  }

  return (
    <Screen
      top={<BrandBar name={user?.username} onAvatar={() => router.push('/account')} />}
      title="Activity"
      refreshing={isRefetching}
      onRefresh={refetch}>
      {error ? <Notice tone="danger">{error.message}</Notice> : null}
      <Field label="Search activity" value={search} onChangeText={setSearch} placeholder="Project or activity" autoCorrect={false} />
      <View style={styles.filters}>
        {([['all', 'All'], ['chain', 'Transactions'], ['review', 'Reviews']] as const).map(([value, label]) => (
          <Tap key={value} accessibilityLabel={label} accessibilityState={{ selected: filter === value }} onPress={() => setFilter(value)}
            style={[styles.filter, { backgroundColor: filter === value ? theme.accent : theme.surface, borderColor: filter === value ? theme.accent : theme.line }]}>
            <Text style={[Type.label, { color: filter === value ? theme.onAccent : theme.text }]}>{label}</Text>
          </Tap>
        ))}
      </View>
      {data && data.items.length === 0 ? <Notice>No transactions yet.</Notice> : null}
      {data && data.items.length > 0 && items.length === 0 ? <Notice>No activity matches your search or filter.</Notice> : null}
      {[...groups].map(([month, entries]) => (
        <View key={month} style={styles.group}>
          <View style={[styles.groupHeader, { borderColor: theme.line }]}>
            <Text accessibilityRole="header" style={[Type.label, { color: theme.text }]}>{month}</Text>
            <Text style={[Type.meta, { color: theme.textSecondary }]}>{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</Text>
          </View>
          {entries.map((item) => <ActivityRow key={item.id} item={item} />)}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filter: { minHeight: 44, borderRadius: 24, borderWidth: 1, justifyContent: 'center', paddingHorizontal: 16 },
  group: { gap: 8 },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, paddingBottom: 10, paddingTop: 8 },
});
