/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Source: website assets/frontend/scss/config/_nbk-variables.scss.
export const BrandColors = {
  red: '#EA5056',
  purple: '#672450',
  white: '#FFFFFF',
  black: '#000000',
  gray100: '#F2F1EE',
  gray200: '#F7F7F7',
  gray300: '#AAAAAA',
  gray400: '#717171',
  gray500: '#646464',
  gray600: '#1C1C1C',
  gray700: '#222222',
} as const;

// Semantic roles adapt the website palette for light and dark mobile interfaces.
export const Colors = {
  light: {
    text: BrandColors.black,
    background: BrandColors.white,
    backgroundElement: BrandColors.gray100,
    backgroundSelected: BrandColors.gray300,
    textSecondary: BrandColors.gray500,
    primary: BrandColors.red,
    onPrimary: BrandColors.black,
    border: BrandColors.gray400,
  },
  dark: {
    text: BrandColors.white,
    background: BrandColors.gray600,
    backgroundElement: BrandColors.gray700,
    backgroundSelected: BrandColors.gray500,
    textSecondary: BrandColors.gray300,
    primary: BrandColors.red,
    onPrimary: BrandColors.black,
    border: BrandColors.gray300,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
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

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
