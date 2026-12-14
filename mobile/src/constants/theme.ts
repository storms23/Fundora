import { Platform, useColorScheme } from 'react-native';

import type { Tone } from '@/lib/format/status';

// The citron action color and evergreen money surface carry between light and dark modes.
const shared = {
  primary: '#d8f853',
  onPrimary: '#101b16',
  cardGradient: 'linear-gradient(115deg, #0b1812 8%, #132c1f 64%, #234733 100%)',
  cardFallback: '#132c1f',
  cardLine: '#34533f',
  onDark: '#fafcf6',
  quietDark: '#b9d2c1',
} as const;

export const Colors = {
  light: {
    ...shared,
    background: '#f8f7f1',
    surface: '#fffefa',
    text: '#101b16',
    textSecondary: '#526258',
    line: '#dce2d8',
    fieldLine: '#839286',
    accent: '#1d5137',
    onAccent: '#fffefa',
    accentSoft: '#e9efe3',
    coral: '#814518',
    coralSoft: '#f6edde',
    danger: '#a3261b',
    dangerSoft: '#fce9e6',
    warningSoft: '#fff3d1',
    warning: '#6f4b00',
  },
  dark: {
    ...shared,
    background: '#0e1712',
    surface: '#17251d',
    text: '#f3f6ed',
    textSecondary: '#b3c3b8',
    line: '#304237',
    fieldLine: '#758e7e',
    accent: '#bde9c6',
    onAccent: '#0e1712',
    accentSoft: '#25382d',
    coral: '#f7a07a',
    coralSoft: '#3a2a22',
    danger: '#ff9c90',
    dangerSoft: '#3d1f1b',
    warningSoft: '#3a3018',
    warning: '#f2ce72',
  },
} as const;

export type Palette = (typeof Colors)['light' | 'dark'];

export function useTheme(): Palette {
  return Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export function toneColors(theme: Palette, tone: Tone): { fg: string; bg: string } {
  switch (tone) {
    case 'progress':
      return { fg: theme.accent, bg: theme.accentSoft };
    case 'success':
      return { fg: theme.onPrimary, bg: theme.primary };
    case 'danger':
      return { fg: theme.danger, bg: theme.dangerSoft };
    case 'warning':
      return { fg: theme.warning, bg: theme.warningSoft };
    default:
      return { fg: theme.textSecondary, bg: theme.line };
  }
}

export const Spacing = { one: 4, two: 8, three: 12, four: 16, page: 20, five: 24, six: 32 } as const;
export const Radius = { small: 12, button: 16, card: 24 } as const;

/** Native type with tight display spacing and tabular figures for financial amounts. */
export const Type = {
  display: { fontSize: 46, lineHeight: 48, fontWeight: '800', letterSpacing: -2 },
  amount: { fontSize: 44, lineHeight: 50, fontWeight: '800', letterSpacing: -1.7 },
  title: { fontSize: 32, lineHeight: 36, fontWeight: '800', letterSpacing: -1.1 },
  section: { fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.35 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  meta: { fontSize: 12, lineHeight: 17, fontWeight: '500' },
  eyebrow: { fontSize: 11, lineHeight: 16, fontWeight: '700', letterSpacing: 1.25, textTransform: 'uppercase' },
} as const;

export const Fonts = Platform.select({
  ios: { mono: 'ui-monospace' },
  default: { mono: 'monospace' },
});
