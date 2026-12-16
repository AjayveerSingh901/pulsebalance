import { Colors, type AppTheme } from '@/constants/theme';

/**
 * Returns the active PulseBalance color palette.
 * Defaults to OLED Dark mode in v1.0; accepts an explicit mode for Settings later.
 */
export function useTheme(mode: 'dark' | 'light' = 'dark'): AppTheme {
  return Colors[mode];
}
