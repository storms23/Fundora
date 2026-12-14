import { Image } from 'expo-image';
import type { Tabs } from 'expo-router/js-tabs';
import { useEffect, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions, type DimensionValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Duration, pressSpring } from '@/constants/motion';
import { Radius, Spacing, Type, useTheme } from '@/constants/theme';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export type TabName = 'index' | 'reviews' | 'activity' | 'wallet' | 'staff' | 'account';

// Figma tab icons; Reviews and Staff are not in the design's bar, so they use Material symbols.
const TABS: Record<TabName, { label: string; art?: number; icon?: IconName }> = {
  index: { label: 'Projects', art: require('../../assets/figma/tab-projects.svg') },
  reviews: { label: 'Reviews', icon: 'reviews' },
  activity: { label: 'Activity', art: require('../../assets/figma/tab-activity.svg') },
  wallet: { label: 'Wallet', art: require('../../assets/figma/tab-wallet.svg') },
  staff: { label: 'Support', icon: 'support' },
  account: { label: 'Account', art: require('../../assets/figma/tab-account.svg') },
};

function Item({ name, focused, width, onPress }: { name: TabName; focused: boolean; width: DimensionValue; onPress: () => void }) {
  const theme = useTheme();
  const tab = TABS[name];
  const color = focused ? theme.onPrimary : theme.textSecondary;
  const progress = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    progress.set(focused ? withSpring(1, pressSpring) : withTiming(0, { duration: Duration.fast }));
  }, [focused, progress]);
  const pill = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ scaleX: 0.5 + progress.value * 0.5 }] }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      style={[styles.item, { width }]}>
      <View style={styles.iconBox}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.pill, { backgroundColor: theme.primary }, pill]} />
        {tab.art ? (
          <Image source={tab.art} style={styles.art} tintColor={color} contentFit="contain" />
        ) : (
          <Icon name={tab.icon!} size={21} color={color} />
        )}
      </View>
      <Text style={[styles.label, { color: focused ? theme.text : theme.textSecondary, fontWeight: focused ? '700' : '500' }]}>
        {tab.label}
      </Text>
    </Pressable>
  );
}

export function TabBar({ state, emitter, navigateToTab, hidden }: Props & { hidden?: TabName }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const routes = state.routes.filter((route) => TABS[route.name as TabName] && route.name !== hidden);
  const left = Math.max(insets.left, Spacing.two);
  const right = Math.max(insets.right, Spacing.two);
  const wrap = routes.length * 56 * Math.max(1, fontScale) > width - left - right;
  const itemWidth: DimensionValue = `${100 / Math.max(1, wrap ? Math.ceil(routes.length / 2) : routes.length)}%`;
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { backgroundColor: theme.surface, borderTopColor: theme.line, paddingLeft: left, paddingRight: right, paddingBottom: insets.bottom + Spacing.one }]}>
      {routes.map((route) => {
        const name = route.name as TabName;
        const focused = state.routes[state.index]?.key === route.key;
        return (
          <Item
            key={route.key}
            name={name}
            focused={focused}
            width={itemWidth}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', paddingTop: Spacing.one, borderTopWidth: 1 },
  item: { minHeight: 56, paddingVertical: Spacing.one, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', gap: 3 },
  iconBox: { width: '100%', maxWidth: 48, height: 30, alignItems: 'center', justifyContent: 'center' },
  pill: { borderRadius: Radius.small },
  art: { width: 21, height: 21 },
  label: { ...Type.meta, fontSize: 11, textAlign: 'center' },
});
