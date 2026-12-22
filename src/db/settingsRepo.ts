import { ensureDefaultSettings, getDb } from '@/db/client';
import type {
  AppThemeMode,
  Category9,
  DistanceUnit,
  UserSettings,
  WeightUnit,
} from '@/types/workout';

interface SettingsRow {
  id: 1;
  weekly_goal: number;
  weight_unit: WeightUnit;
  distance_unit: DistanceUnit;
  default_rest_sec: number;
  sound_enabled: number;
  haptics_enabled: number;
  keep_awake_enabled: number;
  theme: AppThemeMode;
  onboarding_done: number;
  favorite_categories_json: string;
  last_backup_at: number | null;
  updated_at: number;
}

function parseFavoriteCategories(raw: string): Category9[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Category9[]) : [];
  } catch {
    return [];
  }
}

function mapRow(row: SettingsRow): UserSettings {
  return {
    id: 1,
    weeklyGoal: row.weekly_goal,
    weightUnit: row.weight_unit,
    distanceUnit: row.distance_unit,
    defaultRestSec: row.default_rest_sec,
    soundEnabled: row.sound_enabled === 1,
    hapticsEnabled: row.haptics_enabled === 1,
    keepAwakeEnabled: row.keep_awake_enabled === 1,
    theme: row.theme,
    onboardingDone: row.onboarding_done === 1,
    favoriteCategories: parseFavoriteCategories(row.favorite_categories_json),
    lastBackupAt:
      typeof row.last_backup_at === 'number' && Number.isFinite(row.last_backup_at)
        ? row.last_backup_at
        : null,
    updatedAt: row.updated_at,
  };
}

/**
 * Fetches the singleton user settings row, creating defaults if missing.
 */
export async function getSettings(): Promise<UserSettings> {
  const db = await getDb();
  let row = await db.getFirstAsync<SettingsRow>('SELECT * FROM user_settings WHERE id = 1');

  if (!row) {
    await ensureDefaultSettings(db);
    row = await db.getFirstAsync<SettingsRow>('SELECT * FROM user_settings WHERE id = 1');
  }

  if (!row) {
    throw new Error('Failed to load user_settings from SQLite.');
  }

  return mapRow(row);
}

export type SettingsPatch = Partial<Omit<UserSettings, 'id' | 'updatedAt'>>;

/**
 * Updates one or more user setting fields and returns the refreshed settings object.
 */
export async function updateSettings(patch: SettingsPatch): Promise<UserSettings> {
  const db = await getDb();
  const current = await getSettings();
  const next: UserSettings = {
    ...current,
    ...patch,
    weeklyGoal: Math.min(7, Math.max(1, Math.round(patch.weeklyGoal ?? current.weeklyGoal))),
    defaultRestSec: Math.min(
      600,
      Math.max(0, Math.round(patch.defaultRestSec ?? current.defaultRestSec))
    ),
    id: 1,
    updatedAt: Date.now(),
  };

  await db.runAsync(
    `UPDATE user_settings SET
      weekly_goal = ?,
      weight_unit = ?,
      distance_unit = ?,
      default_rest_sec = ?,
      sound_enabled = ?,
      haptics_enabled = ?,
      keep_awake_enabled = ?,
      theme = ?,
      onboarding_done = ?,
      favorite_categories_json = ?,
      last_backup_at = ?,
      updated_at = ?
    WHERE id = 1`,
    [
      next.weeklyGoal,
      next.weightUnit,
      next.distanceUnit,
      next.defaultRestSec,
      next.soundEnabled ? 1 : 0,
      next.hapticsEnabled ? 1 : 0,
      next.keepAwakeEnabled ? 1 : 0,
      next.theme,
      next.onboardingDone ? 1 : 0,
      JSON.stringify(next.favoriteCategories),
      next.lastBackupAt,
      next.updatedAt,
    ]
  );

  return next;
}
