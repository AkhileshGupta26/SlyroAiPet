import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#F5F3FF',
    background: '#0D061F',
    backgroundElement: '#180F35',
    backgroundSelected: '#271952',
    textSecondary: '#A59EC9',
  },
  dark: {
    text: '#F5F3FF',
    background: '#0D061F',
    backgroundElement: '#180F35',
    backgroundSelected: '#271952',
    textSecondary: '#A59EC9',
  },
} as const;

export const SlyroTokens = {
  bgDeep: '#0D061F',
  bgSurface: '#170E33',
  bgElevated: '#23164B',
  borderSubtle: '#35256B',
  borderGlow: '#38BDF8',
  electricBlue: '#38BDF8',
  cyanSpark: '#22D3EE',
  magicPurple: '#A855F7',
  softLavender: '#C4B5FD',
  textPrimary: '#F8FAFC',
  textMuted: '#A59EC9',
  pinkLove: '#F472B6',
  holiPink: '#EC4899',
  diwaliGold: '#F59E0B',
  dangerRose: '#FB7185',
  successEmerald: '#34D399',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
