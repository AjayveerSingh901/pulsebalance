import { ensureDefaultSettings, getDb } from '@/db/client';
import {
  CATEGORY_TO_PILLAR,
  type AppThemeMode,
  type AthleteStyle,
  type Category9,
  type DistanceUnit,
  type UserSettings,
  type WeightUnit,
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
  athlete_style?: string | null;
  onboarding_done: number;
  favorite_categories_json: string;
  last_backup_at: number | null;
  updated_at: number;
}

function parseFavoriteCategories(raw: string): Category9[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is Category9 => typeof item === 'string' && item in CATEGORY_TO_PILLAR
    );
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
    athleteStyle: row.athlete_style === 'female' ? 'female' : 'male',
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
  let updated!: UserSettings;

  await db.withExclusiveTransactionAsync(async (txn) => {
    let row = await txn.getFirstAsync<SettingsRow>('SELECT * FROM user_settings WHERE id = 1');
    if (!row) {
      await ensureDefaultSettings(txn);
      row = await txn.getFirstAsync<SettingsRow>('SELECT * FROM user_settings WHERE id = 1');
    }
    if (!row) {
      throw new Error('Failed to load user_settings from SQLite.');
    }
    const current = mapRow(row);
    const rawGoal =
      typeof patch.weeklyGoal === 'number' && Number.isFinite(patch.weeklyGoal)
        ? patch.weeklyGoal
        : current.weeklyGoal;
    const rawRest =
      typeof patch.defaultRestSec === 'number' && Number.isFinite(patch.defaultRestSec)
        ? patch.defaultRestSec
        : current.defaultRestSec;
    const nextLastBackup =
      patch.lastBackupAt === undefined
        ? current.lastBackupAt
        : typeof patch.lastBackupAt === 'number' && Number.isFinite(patch.lastBackupAt)
          ? patch.lastBackupAt
          : null;

    const nextAthleteStyle: AthleteStyle =
      patch.athleteStyle !== undefined
        ? patch.athleteStyle === 'female'
          ? 'female'
          : 'male'
        : current.athleteStyle;

    updated = {
      ...current,
      ...patch,
      athleteStyle: nextAthleteStyle,
      weeklyGoal: Math.min(7, Math.max(1, Math.round(rawGoal))),
      defaultRestSec: Math.min(600, Math.max(0, Math.round(rawRest))),
      lastBackupAt: nextLastBackup,
      id: 1,
      updatedAt: Date.now(),
    };

    await txn.runAsync(
      `UPDATE user_settings SET
        weekly_goal = ?,
        weight_unit = ?,
        distance_unit = ?,
        default_rest_sec = ?,
        sound_enabled = ?,
        haptics_enabled = ?,
        keep_awake_enabled = ?,
        theme = ?,
        athlete_style = ?,
        onboarding_done = ?,
        favorite_categories_json = ?,
        last_backup_at = ?,
        updated_at = ?
      WHERE id = 1`,
      [
        updated.weeklyGoal,
        updated.weightUnit,
        updated.distanceUnit,
        updated.defaultRestSec,
        updated.soundEnabled ? 1 : 0,
        updated.hapticsEnabled ? 1 : 0,
        updated.keepAwakeEnabled ? 1 : 0,
        updated.theme,
        updated.athleteStyle,
        updated.onboardingDone ? 1 : 0,
        JSON.stringify(updated.favoriteCategories),
        updated.lastBackupAt,
        updated.updatedAt,
      ]
    );
  });

  return updated;
}
