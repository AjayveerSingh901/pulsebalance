import {
  Colors,
  Pillars,
  PillarsLight,
  type AppTheme,
  type PillarKey,
  type PillarPalette,
} from '@/constants/theme';
import { useOptionalSettings } from '@/context/settings-context';
import type { AppThemeMode } from '@/types/workout';

/**
 * Returns the active PulseBalance color palette.
 * Reads live theme preference from SettingsContext (defaults to OLED Dark).
 */
export function useTheme(overrideMode?: AppThemeMode): AppTheme {
  const settingsCtx = useOptionalSettings();
  const mode = overrideMode ?? settingsCtx?.settings.theme ?? 'dark';
  return Colors[mode];
}

/**
 * Returns theme-aware 4-pillar color tokens (deep containers on OLED Dark,
 * soft high-contrast pastel containers on Light Mode).
 */
export function usePillarColors(
  overrideMode?: AppThemeMode
): Record<PillarKey, PillarPalette> {
  const settingsCtx = useOptionalSettings();
  const mode = overrideMode ?? settingsCtx?.settings.theme ?? 'dark';
  return mode === 'light' ? PillarsLight : Pillars;
}
