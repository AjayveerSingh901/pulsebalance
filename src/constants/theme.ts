/**
 * PulseBalance Design System Tokens
 * Matched directly to the Stitch OLED Fitness Dashboard design system.
 */

export interface PillarPalette {
  label: string;
  color: string;
  container: string;
  onContainer: string;
}

export const Pillars = {
  strength: {
    label: 'Strength',
    color: '#FF6B6B',
    container: '#410006',
    onContainer: '#FFB3B0',
  },
  cardio: {
    label: 'Cardio',
    color: '#38BDF8',
    container: '#001E2C',
    onContainer: '#C4E7FF',
  },
  mobility: {
    label: 'Mobility',
    color: '#A78BFA',
    container: '#21005E',
    onContainer: '#E8DDFF',
  },
  sports: {
    label: 'Sports',
    color: '#FBBF24',
    container: '#261A00',
    onContainer: '#FFDF9F',
  },
} as const satisfies Record<string, PillarPalette>;

export type PillarKey = keyof typeof Pillars;

export const PillarsLight: Record<PillarKey, PillarPalette> = {
  strength: {
    label: 'Strength',
    color: '#DC2626',
    container: '#FEE2E2',
    onContainer: '#7F1D1D',
  },
  cardio: {
    label: 'Cardio',
    color: '#0284C7',
    container: '#E0F2FE',
    onContainer: '#0C4A6E',
  },
  mobility: {
    label: 'Mobility',
    color: '#7C3AED',
    container: '#EDE9FE',
    onContainer: '#4C1D95',
  },
  sports: {
    label: 'Sports',
    color: '#D97706',
    container: '#FEF3C7',
    onContainer: '#78350F',
  },
};

export interface AppTheme {
  surface: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  text: string;
  background: string;
  backgroundElement: string;
  backgroundSelected: string;
  textSecondary: string;
}

export const Colors = {
  dark: {
    surface: '#0F1115',
    surfaceContainer: '#1A1E26',
    surfaceContainerHigh: '#232833',
    onSurface: '#F0F0F6',
    onSurfaceVariant: '#AAABB0',
    outline: '#5F6064',
    outlineVariant: '#2F3035',

    primary: '#C8F550',
    onPrimary: '#151F00',
    primaryContainer: '#273500',
    onPrimaryContainer: '#D9FF78',

    text: '#F0F0F6',
    background: '#0F1115',
    backgroundElement: '#1A1E26',
    backgroundSelected: '#232833',
    textSecondary: '#AAABB0',
  },
  light: {
    surface: '#F6F7FA',
    surfaceContainer: '#FFFFFF',
    surfaceContainerHigh: '#ECEEF3',
    onSurface: '#0F1115',
    onSurfaceVariant: '#5F6064',
    outline: '#8D9099',
    outlineVariant: '#DCE0E8',

    primary: '#4A6E00',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D9FF78',
    onPrimaryContainer: '#151F00',

    text: '#0F1115',
    background: '#F6F7FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#ECEEF3',
    textSecondary: '#5F6064',
  },
} satisfies Record<'dark' | 'light', AppTheme>;

export type ThemeColor = keyof AppTheme;

export const Fonts = {
  display: 'SofiaSansSemiCondensed_700Bold',
  displaySemiBold: 'SofiaSansSemiCondensed_600SemiBold',
  body: 'Lexend_400Regular',
  bodyMedium: 'Lexend_500Medium',
  bodySemiBold: 'Lexend_600SemiBold',
  sans: 'Lexend_400Regular',
  mono: 'SourceCodePro_600SemiBold',
  monoBold: 'SourceCodePro_700Bold',
} as const;

export const FontSizes = {
  displayLg: 28,
  headlineMd: 22,
  titleMd: 16,
  titleSm: 14,
  bodyMd: 14,
  bodySm: 12,
  labelLg: 14,
  labelMd: 12,
  labelSm: 12,
  monoMd: 13,
} as const;

export const Radii = {
  sm: 6,
  default: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 20,
  five: 24,
  six: 32,
  pageMargin: 20,
  sectionGap: 20,
} as const;

export const TouchTargets = {
  minTap: 48,
  primaryCtaHeight: 56,
} as const;
