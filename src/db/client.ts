import * as SQLite from 'expo-sqlite';

import { seedStarterCatalog, syncSeedCatalogInTxn } from '@/db/seed';

const DB_NAME = 'pulsebalance.db';
const CURRENT_SCHEMA_VERSION = 7;

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function ensureDefaultSettings(
  db: Pick<SQLite.SQLiteDatabase, 'runAsync'>
): Promise<void> {
  const now = Date.now();
  await db.runAsync(
    `INSERT OR IGNORE INTO user_settings (
      id, weekly_goal, weight_unit, distance_unit, default_rest_sec,
      sound_enabled, haptics_enabled, keep_awake_enabled, theme,
      onboarding_done, favorite_categories_json, updated_at
    ) VALUES (1, 4, 'kg', 'km', 90, 1, 1, 1, 'dark', 0, '[]', ?)`,
    [now]
  );
}

async function migrateToV1(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync(`
      CREATE TABLE IF NOT EXISTS user_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        weekly_goal INTEGER NOT NULL DEFAULT 4,
        weight_unit TEXT NOT NULL DEFAULT 'kg',
        distance_unit TEXT NOT NULL DEFAULT 'km',
        default_rest_sec INTEGER NOT NULL DEFAULT 90,
        sound_enabled INTEGER NOT NULL DEFAULT 1,
        haptics_enabled INTEGER NOT NULL DEFAULT 1,
        keep_awake_enabled INTEGER NOT NULL DEFAULT 1,
        theme TEXT NOT NULL DEFAULT 'dark',
        onboarding_done INTEGER NOT NULL DEFAULT 0,
        favorite_categories_json TEXT NOT NULL DEFAULT '[]',
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS exercises (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        category_9 TEXT NOT NULL,
        pillar_4 TEXT NOT NULL,
        engine_type TEXT NOT NULL,
        equipment TEXT NOT NULL DEFAULT 'None',
        form_cue TEXT NOT NULL DEFAULT '',
        is_custom INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS programs (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category_9 TEXT NOT NULL,
        pillar_4 TEXT NOT NULL,
        engine_type TEXT NOT NULL,
        duration_min INTEGER NOT NULL DEFAULT 20,
        difficulty TEXT NOT NULL DEFAULT 'beginner',
        equipment TEXT NOT NULL DEFAULT 'None',
        is_custom INTEGER NOT NULL DEFAULT 0,
        is_seed INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS program_items (
        id TEXT PRIMARY KEY NOT NULL,
        program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
        order_index INTEGER NOT NULL,
        target_sets INTEGER NOT NULL DEFAULT 3,
        target_reps INTEGER NOT NULL DEFAULT 10,
        work_sec INTEGER NOT NULL DEFAULT 45,
        rest_sec INTEGER NOT NULL DEFAULT 60,
        notes TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS workout_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        program_id TEXT REFERENCES programs(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        category_9 TEXT NOT NULL,
        pillar_4 TEXT NOT NULL,
        engine_type TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        ended_at INTEGER NOT NULL,
        duration_sec INTEGER NOT NULL DEFAULT 0,
        distance_meters REAL,
        effort TEXT,
        notes TEXT NOT NULL DEFAULT '',
        is_completed INTEGER NOT NULL DEFAULT 1,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS set_logs (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
        exercise_id TEXT REFERENCES exercises(id) ON DELETE SET NULL,
        exercise_name_snap TEXT NOT NULL,
        set_number INTEGER NOT NULL,
        weight_kg REAL,
        reps INTEGER,
        duration_sec INTEGER,
        is_completed INTEGER NOT NULL DEFAULT 1,
        is_pr INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS active_draft (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        engine_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_program_items_program
        ON program_items (program_id, order_index);

      CREATE INDEX IF NOT EXISTS idx_sessions_started
        ON workout_sessions (started_at DESC);

      CREATE INDEX IF NOT EXISTS idx_sessions_pillar
        ON workout_sessions (pillar_4, started_at DESC);

      CREATE INDEX IF NOT EXISTS idx_set_logs_session
        ON set_logs (session_id, set_number);

      CREATE INDEX IF NOT EXISTS idx_set_logs_exercise
        ON set_logs (exercise_id);
    `);

    await ensureDefaultSettings(txn);
    await txn.execAsync('PRAGMA user_version = 1;');
  });
}

async function migrateToV2(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    const columns = await txn.getAllAsync<{ name: string }>(
      'PRAGMA table_info(user_settings);'
    );
    const hasLastBackupAt = columns.some((c) => c.name === 'last_backup_at');
    if (!hasLastBackupAt) {
      await txn.execAsync(
        'ALTER TABLE user_settings ADD COLUMN last_backup_at INTEGER;'
      );
    }
    await txn.execAsync('PRAGMA user_version = 2;');
  });
}

async function migrateToV3(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    const columns = await txn.getAllAsync<{ name: string }>(
      'PRAGMA table_info(set_logs);'
    );
    const colNames = new Set(columns.map((c) => c.name));
    if (!colNames.has('is_warmup')) {
      await txn.execAsync(
        'ALTER TABLE set_logs ADD COLUMN is_warmup INTEGER NOT NULL DEFAULT 0;'
      );
    }
    if (!colNames.has('note')) {
      await txn.execAsync(
        "ALTER TABLE set_logs ADD COLUMN note TEXT NOT NULL DEFAULT '';"
      );
    }
    await txn.execAsync('PRAGMA user_version = 3;');
  });
}

async function migrateToV4(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await syncSeedCatalogInTxn(txn);
    await txn.execAsync('PRAGMA user_version = 4;');
  });
}

async function migrateToV5(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    const columns = await txn.getAllAsync<{ name: string }>(
      'PRAGMA table_info(user_settings);'
    );
    const hasAthleteStyle = columns.some((c) => c.name === 'athlete_style');
    if (!hasAthleteStyle) {
      await txn.execAsync(
        "ALTER TABLE user_settings ADD COLUMN athlete_style TEXT NOT NULL DEFAULT 'male';"
      );
    }
    await txn.execAsync('PRAGMA user_version = 5;');
  });
}

async function migrateToV6(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    const columns = await txn.getAllAsync<{ name: string }>(
      'PRAGMA table_info(user_settings);'
    );
    const colNames = new Set(columns.map((c) => c.name));
    if (!colNames.has('display_name')) {
      await txn.execAsync(
        "ALTER TABLE user_settings ADD COLUMN display_name TEXT NOT NULL DEFAULT '';"
      );
    }
    if (!colNames.has('gender')) {
      await txn.execAsync('ALTER TABLE user_settings ADD COLUMN gender TEXT;');
    }
    if (!colNames.has('date_of_birth')) {
      await txn.execAsync(
        'ALTER TABLE user_settings ADD COLUMN date_of_birth TEXT;'
      );
    }
    if (!colNames.has('height_cm')) {
      await txn.execAsync('ALTER TABLE user_settings ADD COLUMN height_cm REAL;');
    }
    if (!colNames.has('height_unit')) {
      await txn.execAsync(
        "ALTER TABLE user_settings ADD COLUMN height_unit TEXT NOT NULL DEFAULT 'cm';"
      );
    }
    if (!colNames.has('current_weight_kg')) {
      await txn.execAsync(
        'ALTER TABLE user_settings ADD COLUMN current_weight_kg REAL;'
      );
    }
    if (!colNames.has('target_weight_kg')) {
      await txn.execAsync(
        'ALTER TABLE user_settings ADD COLUMN target_weight_kg REAL;'
      );
    }
    if (!colNames.has('diet_type')) {
      await txn.execAsync('ALTER TABLE user_settings ADD COLUMN diet_type TEXT;');
    }
    await txn.execAsync('PRAGMA user_version = 6;');
  });
}

async function migrateToV7(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await syncSeedCatalogInTxn(txn);
    await txn.execAsync(`PRAGMA user_version = ${CURRENT_SCHEMA_VERSION};`);
  });
}

export async function runDatabaseMigrations(
  db: SQLite.SQLiteDatabase
): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await migrateToV1(db);
  }
  if (currentVersion < 2) {
    await migrateToV2(db);
  }
  if (currentVersion < 3) {
    await migrateToV3(db);
  }
  if (currentVersion < 4) {
    // When upgrading past v4 to v7, migrateToV7 runs syncSeedCatalogInTxn once.
    if (CURRENT_SCHEMA_VERSION >= 7) {
      await db.execAsync('PRAGMA user_version = 4;');
    } else {
      await migrateToV4(db);
    }
  }
  if (currentVersion < 5) {
    await migrateToV5(db);
  }
  if (currentVersion < 6) {
    await migrateToV6(db);
  }
  if (currentVersion < 7) {
    await migrateToV7(db);
  }
}

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  await runDatabaseMigrations(db);

  await seedStarterCatalog(db);

  dbInstance = db;
  return db;
}

/**
 * Initializes the local SQLite database once and runs any pending schema migrations.
 */
export async function initDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = openAndMigrate().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

/**
 * Returns the initialized SQLite database handle for repository queries.
 */
export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  return initDatabase();
}
