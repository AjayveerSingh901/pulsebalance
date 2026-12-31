import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { ensureDefaultSettings, getDb } from '@/db/client';
import { recomputePrsForExercisesInTxn } from '@/db/sessionRepo';
import {
  isValidDietType,
  isValidGender,
  isValidHeightUnit,
  MAX_HEIGHT_CM,
  MAX_WEIGHT_KG,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  sanitizeDisplayName,
  validateDobIso,
} from '@/services/profileService';
import { CATEGORY_TO_PILLAR } from '@/types/workout';

const BACKUP_APP_ID = 'pulsebalance';
const BACKUP_SCHEMA_VERSION = 1;
const MAX_BACKUP_FILE_BYTES = 10 * 1024 * 1024; // 10 MB safety cap against OOM
const MAX_REASONABLE_FUTURE_MS = 365 * 24 * 60 * 60 * 1000; // +1 year clock drift bound

interface BackupSettingsRow {
  weekly_goal: number;
  weight_unit: string;
  distance_unit: string;
  default_rest_sec: number;
  sound_enabled: number;
  haptics_enabled: number;
  keep_awake_enabled: number;
  theme: string;
  athlete_style?: string;
  display_name?: string;
  gender?: string | null;
  date_of_birth?: string | null;
  height_cm?: number | null;
  height_unit?: string;
  current_weight_kg?: number | null;
  target_weight_kg?: number | null;
  diet_type?: string | null;
  onboarding_done: number;
  favorite_categories_json: string;
  last_backup_at?: number | null;
  updated_at: number;
}

interface BackupExerciseRow {
  id: string;
  name: string;
  category_9: string;
  pillar_4: string;
  engine_type: string;
  equipment: string;
  form_cue: string;
  is_custom: number;
  updated_at: number;
}

interface BackupProgramRow {
  id: string;
  title: string;
  description: string;
  category_9: string;
  pillar_4: string;
  engine_type: string;
  duration_min: number;
  difficulty: string;
  equipment: string;
  is_custom: number;
  is_seed: number;
  created_at: number;
  updated_at: number;
}

interface BackupProgramItemRow {
  id: string;
  program_id: string;
  exercise_id: string;
  order_index: number;
  target_sets: number;
  target_reps: number;
  work_sec: number;
  rest_sec: number;
  notes: string;
}

interface BackupSessionRow {
  id: string;
  program_id: string | null;
  title: string;
  category_9: string;
  pillar_4: string;
  engine_type: string;
  started_at: number;
  ended_at: number;
  duration_sec: number;
  distance_meters: number | null;
  effort: string | null;
  notes: string;
  is_completed: number;
  updated_at: number;
}

interface BackupSetLogRow {
  id: string;
  session_id: string;
  exercise_id: string | null;
  exercise_name_snap: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  duration_sec: number | null;
  is_completed: number;
  is_pr: number;
  is_warmup?: number;
  note?: string;
}

export interface PulseBalanceBackupV1 {
  app: typeof BACKUP_APP_ID;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  data: {
    userSettings: BackupSettingsRow | null;
    customExercises: BackupExerciseRow[];
    customPrograms: BackupProgramRow[];
    customProgramItems: BackupProgramItemRow[];
    workoutSessions: BackupSessionRow[];
    setLogs: BackupSetLogRow[];
  };
}

export interface BackupSummary {
  exportedAt: string;
  workoutCount: number;
  setCount: number;
  customProgramCount: number;
  customExerciseCount: number;
}

export interface RestoreResult {
  workoutsAdded: number;
  setsAdded: number;
  programsAdded: number;
  exercisesAdded: number;
  settingsRestored: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toFiniteNumber(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function toSafeTimestamp(val: unknown, fallback: number, maxFutureMs?: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
    return fallback;
  }
  const ceiling = maxFutureMs ?? 8.64e15;
  return val > ceiling ? fallback : Math.round(val);
}

function toNullableNonNegativeNumber(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : null;
}

const VALID_PILLARS = new Set(['strength', 'cardio', 'mobility', 'sports']);
const VALID_ENGINES = new Set(['set_rep', 'guided_timer', 'session_log']);
const VALID_DIFFICULTIES = new Set(['beginner', 'intermediate', 'all']);

function normalizeCategory9(raw: unknown): string {
  return typeof raw === 'string' && raw in CATEGORY_TO_PILLAR ? raw : 'strength';
}

function normalizePillar4(raw: unknown, category9: string): string {
  if (typeof raw === 'string' && VALID_PILLARS.has(raw)) {
    return raw;
  }
  return CATEGORY_TO_PILLAR[category9 as keyof typeof CATEGORY_TO_PILLAR] ?? 'strength';
}

function normalizeEngineType(raw: unknown): string {
  return typeof raw === 'string' && VALID_ENGINES.has(raw) ? raw : 'set_rep';
}

function normalizeDifficulty(raw: unknown): string {
  if (raw === 'advanced') {
    return 'intermediate';
  }
  return typeof raw === 'string' && VALID_DIFFICULTIES.has(raw) ? raw : 'all';
}

function requireOptionalArray(
  obj: Record<string, unknown>,
  key: string
): unknown[] {
  const val = obj[key];
  if (val === undefined) {
    return [];
  }
  if (!Array.isArray(val)) {
    throw new Error(`Backup field "${key}" must be an array.`);
  }
  return val;
}

function toIntFlag(val: unknown, fallback = 0): number {
  if (val === 1 || val === true) {
    return 1;
  }
  if (val === 0 || val === false) {
    return 0;
  }
  return fallback;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function buildBackupFilename(date = new Date()): string {
  return `pulsebalance-backup-${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}.json`;
}

function sanitizeFavoriteCategoriesJson(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '[]';
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return '[]';
    }
    const valid = parsed.filter(
      (item): item is string => typeof item === 'string' && item in CATEGORY_TO_PILLAR
    );
    return JSON.stringify(valid);
  } catch {
    return '[]';
  }
}

export function getBackupSummary(backup: PulseBalanceBackupV1): BackupSummary {
  return {
    exportedAt: backup.exportedAt,
    workoutCount: backup.data.workoutSessions.length,
    setCount: backup.data.setLogs.length,
    customProgramCount: backup.data.customPrograms.length,
    customExerciseCount: backup.data.customExercises.length,
  };
}

/**
 * Pure parser & validator for PulseBalance v1 JSON backup files.
 */
export function parseBackupPayload(rawJson: string): PulseBalanceBackupV1 {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Backup file format is invalid.');
  }
  if (parsed.app !== BACKUP_APP_ID) {
    throw new Error('This file is not a PulseBalance backup.');
  }
  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error(`Unsupported backup version: ${String(parsed.schemaVersion)}.`);
  }
  if (!isRecord(parsed.data)) {
    throw new Error('Backup file is missing data section.');
  }

  const d = parsed.data;
  const rawExercises = requireOptionalArray(d, 'customExercises');
  const rawPrograms = requireOptionalArray(d, 'customPrograms');
  const rawProgramItems = requireOptionalArray(d, 'customProgramItems');
  const rawSessions = requireOptionalArray(d, 'workoutSessions');
  const rawSetLogs = requireOptionalArray(d, 'setLogs');

  const now = Date.now();

  let userSettings: BackupSettingsRow | null = null;
  if (isRecord(d.userSettings)) {
    const s = d.userSettings;
    const rawGoal = Math.round(toFiniteNumber(s.weekly_goal, 4));
    const rawRest = Math.round(toFiniteNumber(s.default_rest_sec, 90));
    userSettings = {
      weekly_goal: Math.min(7, Math.max(1, rawGoal)),
      weight_unit: s.weight_unit === 'lbs' ? 'lbs' : 'kg',
      distance_unit: s.distance_unit === 'miles' ? 'miles' : 'km',
      default_rest_sec: Math.min(600, Math.max(0, rawRest)),
      sound_enabled: toIntFlag(s.sound_enabled, 1),
      haptics_enabled: toIntFlag(s.haptics_enabled, 1),
      keep_awake_enabled: toIntFlag(s.keep_awake_enabled, 1),
      theme: s.theme === 'light' ? 'light' : 'dark',
      ...(s.athlete_style === 'male' || s.athlete_style === 'female'
        ? { athlete_style: s.athlete_style }
        : {}),
      ...(typeof s.display_name === 'string'
        ? { display_name: sanitizeDisplayName(s.display_name) }
        : {}),
      ...(s.gender === null || isValidGender(s.gender) ? { gender: s.gender } : {}),
      ...(s.date_of_birth === null ||
      (typeof s.date_of_birth === 'string' && validateDobIso(s.date_of_birth, now).valid)
        ? { date_of_birth: s.date_of_birth === '' ? null : s.date_of_birth }
        : {}),
      ...(s.height_cm === null ||
      (typeof s.height_cm === 'number' &&
        Number.isFinite(s.height_cm) &&
        s.height_cm >= MIN_HEIGHT_CM &&
        s.height_cm <= MAX_HEIGHT_CM)
        ? {
            height_cm:
              typeof s.height_cm === 'number'
                ? Math.round(s.height_cm * 100) / 100
                : null,
          }
        : {}),
      ...(isValidHeightUnit(s.height_unit) ? { height_unit: s.height_unit } : {}),
      ...(s.current_weight_kg === null ||
      (typeof s.current_weight_kg === 'number' &&
        Number.isFinite(s.current_weight_kg) &&
        s.current_weight_kg >= MIN_WEIGHT_KG &&
        s.current_weight_kg <= MAX_WEIGHT_KG)
        ? {
            current_weight_kg:
              typeof s.current_weight_kg === 'number'
                ? Math.round(s.current_weight_kg * 100) / 100
                : null,
          }
        : {}),
      ...(s.target_weight_kg === null ||
      (typeof s.target_weight_kg === 'number' &&
        Number.isFinite(s.target_weight_kg) &&
        s.target_weight_kg >= MIN_WEIGHT_KG &&
        s.target_weight_kg <= MAX_WEIGHT_KG)
        ? {
            target_weight_kg:
              typeof s.target_weight_kg === 'number'
                ? Math.round(s.target_weight_kg * 100) / 100
                : null,
          }
        : {}),
      ...(s.diet_type === null || isValidDietType(s.diet_type)
        ? { diet_type: s.diet_type }
        : {}),
      onboarding_done: toIntFlag(s.onboarding_done, 1),
      favorite_categories_json: sanitizeFavoriteCategoriesJson(
        s.favorite_categories_json
      ),
      last_backup_at:
        typeof s.last_backup_at === 'number' &&
        Number.isFinite(s.last_backup_at) &&
        s.last_backup_at >= 0 &&
        s.last_backup_at <= now + MAX_REASONABLE_FUTURE_MS
          ? Math.round(s.last_backup_at)
          : null,
      updated_at: toSafeTimestamp(s.updated_at, 0, now + MAX_REASONABLE_FUTURE_MS),
    };
  }

  const customExercises: BackupExerciseRow[] = rawExercises
    .filter(
      (r): r is Record<string, unknown> =>
        isRecord(r) &&
        typeof r.id === 'string' &&
        r.id.length > 0 &&
        typeof r.name === 'string' &&
        r.name.trim().length > 0
    )
    .map((r) => {
      const cat = normalizeCategory9(r.category_9);
      return {
        id: String(r.id),
        name: String(r.name).trim(),
        category_9: cat,
        pillar_4: normalizePillar4(r.pillar_4, cat),
        engine_type: normalizeEngineType(r.engine_type),
        equipment: typeof r.equipment === 'string' ? r.equipment : 'None',
        form_cue: typeof r.form_cue === 'string' ? r.form_cue : '',
        is_custom: 1,
        updated_at: toSafeTimestamp(r.updated_at, now, now + MAX_REASONABLE_FUTURE_MS),
      };
    });

  const customPrograms: BackupProgramRow[] = rawPrograms
    .filter(
      (r): r is Record<string, unknown> =>
        isRecord(r) &&
        typeof r.id === 'string' &&
        r.id.length > 0 &&
        typeof r.title === 'string' &&
        r.title.trim().length > 0
    )
    .map((r) => {
      const cat = normalizeCategory9(r.category_9);
      return {
        id: String(r.id),
        title: String(r.title).trim(),
        description: typeof r.description === 'string' ? r.description : '',
        category_9: cat,
        pillar_4: normalizePillar4(r.pillar_4, cat),
        engine_type: normalizeEngineType(r.engine_type),
        duration_min: Math.min(1440, Math.max(1, Math.round(toFiniteNumber(r.duration_min, 20)))),
        difficulty: normalizeDifficulty(r.difficulty),
        equipment: typeof r.equipment === 'string' ? r.equipment : 'None',
        is_custom: 1,
        is_seed: 0,
        created_at: toSafeTimestamp(r.created_at, now, now + MAX_REASONABLE_FUTURE_MS),
        updated_at: toSafeTimestamp(r.updated_at, now, now + MAX_REASONABLE_FUTURE_MS),
      };
    });

  const customProgramItems: BackupProgramItemRow[] = rawProgramItems
    .filter(
      (r): r is Record<string, unknown> =>
        isRecord(r) &&
        typeof r.id === 'string' &&
        r.id.length > 0 &&
        typeof r.program_id === 'string' &&
        r.program_id.length > 0 &&
        typeof r.exercise_id === 'string' &&
        r.exercise_id.length > 0
    )
    .map((r) => ({
      id: String(r.id),
      program_id: String(r.program_id),
      exercise_id: String(r.exercise_id),
      order_index: Math.min(500, Math.max(0, Math.round(toFiniteNumber(r.order_index, 0)))),
      target_sets: Math.min(99, Math.max(1, Math.round(toFiniteNumber(r.target_sets, 3)))),
      target_reps: Math.min(999, Math.max(1, Math.round(toFiniteNumber(r.target_reps, 10)))),
      work_sec: Math.min(7200, Math.max(0, Math.round(toFiniteNumber(r.work_sec, 45)))),
      rest_sec: Math.min(600, Math.max(0, Math.round(toFiniteNumber(r.rest_sec, 60)))),
      notes: typeof r.notes === 'string' ? r.notes : '',
    }));

  const workoutSessions: BackupSessionRow[] = rawSessions
    .filter(
      (r): r is Record<string, unknown> =>
        isRecord(r) &&
        typeof r.id === 'string' &&
        r.id.length > 0 &&
        typeof r.title === 'string' &&
        r.title.trim().length > 0
    )
    .map((r) => {
      const cat = normalizeCategory9(r.category_9);
      const startedAt = toSafeTimestamp(r.started_at, now, now + MAX_REASONABLE_FUTURE_MS);
      const rawEndedAt = toSafeTimestamp(r.ended_at, startedAt, now + MAX_REASONABLE_FUTURE_MS);
      return {
        id: String(r.id),
        program_id: typeof r.program_id === 'string' ? r.program_id : null,
        title: String(r.title).trim(),
        category_9: cat,
        pillar_4: normalizePillar4(r.pillar_4, cat),
        engine_type: normalizeEngineType(r.engine_type),
        started_at: startedAt,
        ended_at: Math.max(startedAt, rawEndedAt),
        duration_sec: Math.min(86400, Math.max(0, Math.round(toFiniteNumber(r.duration_sec, 0)))),
        distance_meters: (() => {
          const d = toNullableNonNegativeNumber(r.distance_meters);
          return d !== null ? Math.min(500000, d) : null;
        })(),
        effort:
          r.effort === 'easy' || r.effort === 'moderate' || r.effort === 'hard'
            ? r.effort
            : null,
        notes: typeof r.notes === 'string' ? r.notes : '',
        is_completed: toIntFlag(r.is_completed, 1),
        updated_at: toSafeTimestamp(r.updated_at, now, now + MAX_REASONABLE_FUTURE_MS),
      };
    });

  const setLogs: BackupSetLogRow[] = rawSetLogs
    .filter(
      (r): r is Record<string, unknown> =>
        isRecord(r) &&
        typeof r.id === 'string' &&
        r.id.length > 0 &&
        typeof r.session_id === 'string' &&
        r.session_id.length > 0 &&
        typeof r.exercise_name_snap === 'string'
    )
    .map((r) => {
      const safeWeight = toNullableNonNegativeNumber(r.weight_kg);
      const safeReps = toNullableNonNegativeNumber(r.reps);
      const safeDur = toNullableNonNegativeNumber(r.duration_sec);
      const isCompleted = toIntFlag(r.is_completed, 1);
      const isWarmup = toIntFlag(r.is_warmup, 0);
      return {
        id: String(r.id),
        session_id: String(r.session_id),
        exercise_id: typeof r.exercise_id === 'string' ? r.exercise_id : null,
        exercise_name_snap: String(r.exercise_name_snap),
        set_number: Math.min(200, Math.max(1, Math.round(toFiniteNumber(r.set_number, 1)))),
        weight_kg: safeWeight !== null ? Math.min(2000, safeWeight) : null,
        reps: safeReps !== null ? Math.min(9999, Math.round(safeReps)) : null,
        duration_sec: safeDur !== null ? Math.min(86400, Math.round(safeDur)) : null,
        is_completed: isCompleted,
        is_pr: isCompleted === 1 && isWarmup === 0 ? toIntFlag(r.is_pr, 0) : 0,
        is_warmup: isWarmup,
        note: typeof r.note === 'string' ? r.note.trim().slice(0, 240) : '',
      };
    });

  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt:
      typeof parsed.exportedAt === 'string'
        ? parsed.exportedAt
        : new Date(now).toISOString(),
    data: {
      userSettings,
      customExercises,
      customPrograms,
      customProgramItems,
      workoutSessions,
      setLogs,
    },
  };
}

export async function createBackupPayload(): Promise<PulseBalanceBackupV1> {
  const db = await getDb();
  await ensureDefaultSettings(db);

  const [
    userSettings,
    customExercises,
    customPrograms,
    customProgramItems,
    workoutSessions,
    setLogs,
  ] = await Promise.all([
    db.getFirstAsync<BackupSettingsRow>(
      `SELECT weekly_goal, weight_unit, distance_unit, default_rest_sec,
              sound_enabled, haptics_enabled, keep_awake_enabled, theme,
              athlete_style, display_name, gender, date_of_birth,
              height_cm, height_unit, current_weight_kg, target_weight_kg,
              diet_type, onboarding_done, favorite_categories_json,
              last_backup_at, updated_at
       FROM user_settings WHERE id = 1`
    ),
    db.getAllAsync<BackupExerciseRow>(
      `SELECT id, name, category_9, pillar_4, engine_type, equipment, form_cue, is_custom, updated_at
       FROM exercises WHERE is_custom = 1 ORDER BY name ASC`
    ),
    db.getAllAsync<BackupProgramRow>(
      `SELECT id, title, description, category_9, pillar_4, engine_type, duration_min,
              difficulty, equipment, is_custom, is_seed, created_at, updated_at
       FROM programs WHERE is_custom = 1 ORDER BY created_at ASC`
    ),
    db.getAllAsync<BackupProgramItemRow>(
      `SELECT pi.id, pi.program_id, pi.exercise_id, pi.order_index, pi.target_sets,
              pi.target_reps, pi.work_sec, pi.rest_sec, pi.notes
       FROM program_items pi
       INNER JOIN programs p ON p.id = pi.program_id
       WHERE p.is_custom = 1
       ORDER BY pi.program_id ASC, pi.order_index ASC`
    ),
    db.getAllAsync<BackupSessionRow>(
      `SELECT id, program_id, title, category_9, pillar_4, engine_type, started_at, ended_at,
              duration_sec, distance_meters, effort, notes, is_completed, updated_at
       FROM workout_sessions ORDER BY started_at ASC`
    ),
    db.getAllAsync<BackupSetLogRow>(
      `SELECT sl.id, sl.session_id, sl.exercise_id, sl.exercise_name_snap, sl.set_number,
              sl.weight_kg, sl.reps, sl.duration_sec, sl.is_completed, sl.is_pr, sl.is_warmup, sl.note
       FROM set_logs sl
       INNER JOIN workout_sessions ws ON ws.id = sl.session_id
       ORDER BY sl.rowid ASC`
    ),
  ]);

  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      userSettings: userSettings ?? null,
      customExercises,
      customPrograms,
      customProgramItems,
      workoutSessions,
      setLogs,
    },
  };
}

export async function exportBackupToShareSheet(): Promise<BackupSummary> {
  const payload = await createBackupPayload();
  const filename = buildBackupFilename();
  const json = JSON.stringify(payload, null, 2);

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(json);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Export PulseBalance Backup',
    UTI: 'public.json',
  });

  return getBackupSummary(payload);
}

export async function pickBackupFile(): Promise<PulseBalanceBackupV1 | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (res.canceled || res.assets.length === 0) {
    return null;
  }

  const asset = res.assets[0];
  if (typeof asset.size === 'number' && asset.size > MAX_BACKUP_FILE_BYTES) {
    throw new Error('Backup file is too large (max 10 MB).');
  }
  const file = new File(asset.uri);
  if (typeof file.size === 'number' && file.size > MAX_BACKUP_FILE_BYTES) {
    throw new Error('Backup file is too large (max 10 MB).');
  }
  const raw = await file.text();
  if (raw.length > MAX_BACKUP_FILE_BYTES) {
    throw new Error('Backup file is too large (max 10 MB).');
  }
  return parseBackupPayload(raw);
}

/**
 * Merges a validated PulseBalance backup atomically using INSERT OR IGNORE,
 * protecting existing sessions while restoring missing records and user settings.
 */
export async function restoreBackupMerge(
  backup: PulseBalanceBackupV1
): Promise<RestoreResult> {
  const db = await getDb();
  let workoutsAdded = 0;
  let setsAdded = 0;
  let programsAdded = 0;
  let exercisesAdded = 0;
  let settingsRestored = false;

  await db.withExclusiveTransactionAsync(async (txn) => {
    await ensureDefaultSettings(txn);

    if (backup.data.userSettings) {
      const s = backup.data.userSettings;
      const existingSettings = await txn.getFirstAsync<{
        athlete_style?: string;
        display_name?: string;
        gender?: string | null;
        date_of_birth?: string | null;
        height_cm?: number | null;
        height_unit?: string;
        current_weight_kg?: number | null;
        target_weight_kg?: number | null;
        diet_type?: string | null;
        onboarding_done: number;
        last_backup_at: number | null;
        updated_at: number;
      }>(
        `SELECT athlete_style, display_name, gender, date_of_birth,
                height_cm, height_unit, current_weight_kg, target_weight_kg,
                diet_type, onboarding_done, last_backup_at, updated_at
         FROM user_settings WHERE id = 1`
      );
      const incomingBackupAt = s.last_backup_at ?? null;
      const mergedBackupAt =
        existingSettings?.last_backup_at && incomingBackupAt
          ? Math.max(existingSettings.last_backup_at, incomingBackupAt)
          : (existingSettings?.last_backup_at ?? incomingBackupAt);
      const nextAthleteStyle =
        s.athlete_style === 'female' || s.athlete_style === 'male'
          ? s.athlete_style
          : existingSettings?.athlete_style === 'female'
            ? 'female'
            : 'male';
      const nextDisplayName =
        s.display_name !== undefined
          ? s.display_name
          : (existingSettings?.display_name ?? '');
      const nextGender =
        s.gender !== undefined ? s.gender : (existingSettings?.gender ?? null);
      const nextDob =
        s.date_of_birth !== undefined
          ? s.date_of_birth
          : (existingSettings?.date_of_birth ?? null);
      const nextHeightCm =
        s.height_cm !== undefined
          ? s.height_cm
          : (existingSettings?.height_cm ?? null);
      const nextHeightUnit =
        s.height_unit !== undefined
          ? s.height_unit
          : (existingSettings?.height_unit ?? 'cm');
      const nextCurrentWeightKg =
        s.current_weight_kg !== undefined
          ? s.current_weight_kg
          : (existingSettings?.current_weight_kg ?? null);
      const nextTargetWeightKg =
        s.target_weight_kg !== undefined
          ? s.target_weight_kg
          : (existingSettings?.target_weight_kg ?? null);
      const nextDietType =
        s.diet_type !== undefined
          ? s.diet_type
          : (existingSettings?.diet_type ?? null);

      const isFreshDefaultInstall =
        existingSettings !== null &&
        existingSettings.onboarding_done === 0 &&
        existingSettings.last_backup_at === null;
      const shouldRestoreSettings =
        !existingSettings ||
        isFreshDefaultInstall ||
        s.updated_at > existingSettings.updated_at;

      if (shouldRestoreSettings) {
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
             display_name = ?,
             gender = ?,
             date_of_birth = ?,
             height_cm = ?,
             height_unit = ?,
             current_weight_kg = ?,
             target_weight_kg = ?,
             diet_type = ?,
             onboarding_done = ?,
             favorite_categories_json = ?,
             last_backup_at = ?,
             updated_at = ?
           WHERE id = 1`,
          [
            s.weekly_goal,
            s.weight_unit,
            s.distance_unit,
            s.default_rest_sec,
            s.sound_enabled,
            s.haptics_enabled,
            s.keep_awake_enabled,
            s.theme,
            nextAthleteStyle,
            nextDisplayName,
            nextGender,
            nextDob,
            nextHeightCm,
            nextHeightUnit,
            nextCurrentWeightKg,
            nextTargetWeightKg,
            nextDietType,
            existingSettings?.onboarding_done === 1 ? 1 : s.onboarding_done,
            s.favorite_categories_json,
            mergedBackupAt,
            s.updated_at,
          ]
        );
        settingsRestored = true;
      } else if (mergedBackupAt !== existingSettings.last_backup_at) {
        await txn.runAsync('UPDATE user_settings SET last_backup_at = ? WHERE id = 1', [
          mergedBackupAt,
        ]);
      }
    }

    for (const ex of backup.data.customExercises) {
      const r = await txn.runAsync(
        `INSERT OR IGNORE INTO exercises
          (id, name, category_9, pillar_4, engine_type, equipment, form_cue, is_custom, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          ex.id,
          ex.name,
          ex.category_9,
          ex.pillar_4,
          ex.engine_type,
          ex.equipment,
          ex.form_cue,
          ex.updated_at,
        ]
      );
      exercisesAdded += r.changes;
    }

    const insertedProgramIds = new Set<string>();
    for (const prog of backup.data.customPrograms) {
      const r = await txn.runAsync(
        `INSERT OR IGNORE INTO programs
          (id, title, description, category_9, pillar_4, engine_type, duration_min,
           difficulty, equipment, is_custom, is_seed, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)`,
        [
          prog.id,
          prog.title,
          prog.description,
          prog.category_9,
          prog.pillar_4,
          prog.engine_type,
          prog.duration_min,
          prog.difficulty,
          prog.equipment,
          prog.created_at,
          prog.updated_at,
        ]
      );
      programsAdded += r.changes;
      if (r.changes > 0) {
        insertedProgramIds.add(prog.id);
      }
    }

    // Lookup valid IDs once so FK constraints are always satisfied safely
    const validProgRows = await txn.getAllAsync<{ id: string }>('SELECT id FROM programs');
    const validProgramIds = new Set(validProgRows.map((r) => r.id));

    const validExRows = await txn.getAllAsync<{ id: string }>('SELECT id FROM exercises');
    const validExerciseIds = new Set(validExRows.map((r) => r.id));

    for (const item of backup.data.customProgramItems) {
      if (
        !insertedProgramIds.has(item.program_id) ||
        !validExerciseIds.has(item.exercise_id)
      ) {
        continue;
      }
      await txn.runAsync(
        `INSERT OR IGNORE INTO program_items
          (id, program_id, exercise_id, order_index, target_sets, target_reps, work_sec, rest_sec, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.program_id,
          item.exercise_id,
          item.order_index,
          item.target_sets,
          item.target_reps,
          item.work_sec,
          item.rest_sec,
          item.notes,
        ]
      );
    }

    for (const sess of backup.data.workoutSessions) {
      const safeProgramId =
        sess.program_id && validProgramIds.has(sess.program_id)
          ? sess.program_id
          : null;
      const r = await txn.runAsync(
        `INSERT OR IGNORE INTO workout_sessions
          (id, program_id, title, category_9, pillar_4, engine_type, started_at, ended_at,
           duration_sec, distance_meters, effort, notes, is_completed, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sess.id,
          safeProgramId,
          sess.title,
          sess.category_9,
          sess.pillar_4,
          sess.engine_type,
          sess.started_at,
          sess.ended_at,
          sess.duration_sec,
          sess.distance_meters,
          sess.effort,
          sess.notes,
          sess.is_completed,
          sess.updated_at,
        ]
      );
      workoutsAdded += r.changes;
    }

    const validSessRows = await txn.getAllAsync<{
      id: string;
      engine_type?: string;
      is_completed?: number;
    }>('SELECT id, engine_type, is_completed FROM workout_sessions');
    const validSessionIds = new Set(validSessRows.map((r) => r.id));
    const prEligibleSessionIds = new Set<string>();
    for (const s of backup.data.workoutSessions) {
      if (s.engine_type === 'set_rep' && s.is_completed === 1) {
        prEligibleSessionIds.add(s.id);
      }
    }
    for (const r of validSessRows) {
      if (r.engine_type === 'set_rep' && r.is_completed === 1) {
        prEligibleSessionIds.add(r.id);
      }
    }

    const affectedExerciseIds: string[] = [];
    for (const set of backup.data.setLogs) {
      if (!validSessionIds.has(set.session_id)) {
        continue;
      }
      const safeExerciseId =
        set.exercise_id && validExerciseIds.has(set.exercise_id)
          ? set.exercise_id
          : null;
      const allowPr =
        safeExerciseId !== null && prEligibleSessionIds.has(set.session_id);
      const r = await txn.runAsync(
        `INSERT OR IGNORE INTO set_logs
          (id, session_id, exercise_id, exercise_name_snap, set_number,
           weight_kg, reps, duration_sec, is_completed, is_pr, is_warmup, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          set.id,
          set.session_id,
          safeExerciseId,
          set.exercise_name_snap,
          set.set_number,
          set.weight_kg,
          set.reps,
          set.duration_sec,
          set.is_completed,
          allowPr ? set.is_pr : 0,
          set.is_warmup ?? 0,
          set.note ?? '',
        ]
      );
      setsAdded += r.changes;
      if (r.changes > 0 && safeExerciseId) {
        affectedExerciseIds.push(safeExerciseId);
      }
    }

    if (affectedExerciseIds.length > 0) {
      await recomputePrsForExercisesInTxn(txn, affectedExerciseIds);
    }
  });

  return {
    workoutsAdded,
    setsAdded,
    programsAdded,
    exercisesAdded,
    settingsRestored,
  };
}
