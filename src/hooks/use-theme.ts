import { Colors, type AppTheme } from '@/constants/theme';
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
