const { after, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;

const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'expo-sqlite') return { openDatabaseAsync: async () => ({}) };
  if (request === '@/db/seed') {
    return origLoad.call(this, path.join(dist, 'src', 'db', 'seed.js'), parent, isMain);
  }
  if (request === '@/types/workout') {
    return origLoad.call(this, path.join(dist, 'src', 'types', 'workout.js'), parent, isMain);
  }
  if (request === '@/constants/exerciseCollections') {
    return origLoad.call(
      this,
      path.join(dist, 'src', 'constants', 'exerciseCollections.js'),
      parent,
      isMain
    );
  }
  return origLoad.apply(this, arguments);
};

const { runDatabaseMigrations } = require(path.join(dist, 'src', 'db', 'client.js'));
const { SEED_EXERCISES, SEED_PROGRAMS } = require(path.join(dist, 'src', 'db', 'seed.js'));
const { CATEGORY_TO_PILLAR } = require(path.join(dist, 'src', 'types', 'workout.js'));
const {
  EXERCISE_COLLECTIONS,
  NEW_EXERCISE_IDS,
  getCollectionsForExercise,
} = require(path.join(dist, 'src', 'constants', 'exerciseCollections.js'));

function createMockMigrationDb({ userVersion = 0, tableColumns = {} } = {}) {
  let version = userVersion;
  const cols = {};
  for (const [table, names] of Object.entries(tableColumns)) {
    cols[table] = new Set(names);
  }
  const executedSql = [];
  const runCalls = [];

  const handle = {
    async getFirstAsync(sql) {
      if (/PRAGMA\s+user_version/i.test(sql)) {
        return { user_version: version };
      }
      return null;
    },
    async getAllAsync(sql) {
      const pragmaMatch = sql.match(/PRAGMA\s+table_info\((\w+)\)/i);
      if (pragmaMatch) {
        const set = cols[pragmaMatch[1]] || new Set();
        return [...set].map((name) => ({ name }));
      }
      return [];
    },
    async execAsync(sql) {
      executedSql.push(sql);

      const versionMatch = sql.match(/PRAGMA\s+user_version\s*=\s*(\d+)/i);
      if (versionMatch) {
        version = Number(versionMatch[1]);
      }

      if (/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+user_settings/i.test(sql)) {
        cols.user_settings = cols.user_settings || new Set([
          'id',
          'weekly_goal',
          'weight_unit',
          'distance_unit',
          'default_rest_sec',
          'sound_enabled',
          'haptics_enabled',
          'keep_awake_enabled',
          'theme',
          'onboarding_done',
          'favorite_categories_json',
          'updated_at',
        ]);
      }
      if (/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+set_logs/i.test(sql)) {
        cols.set_logs = cols.set_logs || new Set([
          'id',
          'session_id',
          'exercise_id',
          'exercise_name_snap',
          'set_number',
          'weight_kg',
          'reps',
          'duration_sec',
          'is_completed',
          'is_pr',
        ]);
      }

      const alterMatch = sql.match(/ALTER\s+TABLE\s+(\w+)\s+ADD\s+COLUMN\s+(\w+)/i);
      if (alterMatch) {
        const [, table, col] = alterMatch;
        cols[table] = cols[table] || new Set();
        if (cols[table].has(col)) {
          throw new Error(`Duplicate column name: ${table}.${col}`);
        }
        cols[table].add(col);
      }
    },
    async runAsync(sql, params) {
      runCalls.push({ sql, params });
    },
    async withExclusiveTransactionAsync(fn) {
      await fn(handle);
    },
    getVersion() {
      return version;
    },
    getColumns(table) {
      return cols[table] || new Set();
    },
    executedSql,
    runCalls,
  };

  return handle;
}

describe('runDatabaseMigrations', () => {
  after(() => {
    Module._load = origLoad;
  });

  it('upgrades a fresh v0 database through v1 -> v2 -> v3 -> v4 -> v5 -> v6 -> v7', async () => {
    const db = createMockMigrationDb({ userVersion: 0 });
    await runDatabaseMigrations(db);

    assert.equal(db.getVersion(), 7);
    assert.equal(db.getColumns('user_settings').has('last_backup_at'), true);
    assert.equal(db.getColumns('user_settings').has('athlete_style'), true);
    assert.equal(db.getColumns('user_settings').has('display_name'), true);
    assert.equal(db.getColumns('user_settings').has('gender'), true);
    assert.equal(db.getColumns('user_settings').has('date_of_birth'), true);
    assert.equal(db.getColumns('user_settings').has('height_cm'), true);
    assert.equal(db.getColumns('user_settings').has('height_unit'), true);
    assert.equal(db.getColumns('user_settings').has('current_weight_kg'), true);
    assert.equal(db.getColumns('user_settings').has('target_weight_kg'), true);
    assert.equal(db.getColumns('user_settings').has('diet_type'), true);
    assert.equal(db.getColumns('set_logs').has('is_warmup'), true);
    assert.equal(db.getColumns('set_logs').has('note'), true);
    assert.equal(
      db.runCalls.some((c) => /INSERT\s+OR\s+IGNORE\s+INTO\s+user_settings/i.test(c.sql)),
      true
    );
    assert.equal(
      db.runCalls.some((c) => /DELETE\s+FROM\s+program_items/i.test(c.sql)),
      true
    );
  });

  it('upgrades an existing v1 database to v7 without recreating tables', async () => {
    const db = createMockMigrationDb({
      userVersion: 1,
      tableColumns: {
        user_settings: ['id', 'weekly_goal', 'updated_at'],
        set_logs: ['id', 'session_id', 'set_number'],
      },
    });
    await runDatabaseMigrations(db);

    assert.equal(db.getVersion(), 7);
    assert.equal(db.getColumns('user_settings').has('last_backup_at'), true);
    assert.equal(db.getColumns('user_settings').has('athlete_style'), true);
    assert.equal(db.getColumns('user_settings').has('display_name'), true);
    assert.equal(db.getColumns('user_settings').has('diet_type'), true);
    assert.equal(db.getColumns('set_logs').has('is_warmup'), true);
    assert.equal(db.getColumns('set_logs').has('note'), true);
    assert.equal(
      db.executedSql.some((s) => /CREATE\s+TABLE/i.test(s)),
      false
    );
  });

  it('is idempotent when v2/v3/v5/v6 columns already exist or when already at v7', async () => {
    const partialDb = createMockMigrationDb({
      userVersion: 1,
      tableColumns: {
        user_settings: [
          'id',
          'last_backup_at',
          'athlete_style',
          'display_name',
          'gender',
          'date_of_birth',
          'height_cm',
          'height_unit',
          'current_weight_kg',
          'target_weight_kg',
          'diet_type',
        ],
        set_logs: ['id', 'is_warmup', 'note'],
      },
    });
    await runDatabaseMigrations(partialDb);
    assert.equal(partialDb.getVersion(), 7);
    assert.equal(
      partialDb.executedSql.some((s) => /ALTER\s+TABLE/i.test(s)),
      false
    );

    const beforeCount = partialDb.executedSql.length;
    const beforeRuns = partialDb.runCalls.length;
    await runDatabaseMigrations(partialDb);
    assert.equal(partialDb.executedSql.length, beforeCount);
    assert.equal(partialDb.runCalls.length, beforeRuns);
  });
  it('upgrades an existing v6 database to v7 via seed catalog sync only', async () => {
    const v6Db = createMockMigrationDb({
      userVersion: 6,
      tableColumns: {
        user_settings: [
          'id',
          'last_backup_at',
          'athlete_style',
          'display_name',
          'gender',
          'date_of_birth',
          'height_cm',
          'height_unit',
          'current_weight_kg',
          'target_weight_kg',
          'diet_type',
        ],
        set_logs: ['id', 'is_warmup', 'note'],
      },
    });
    await runDatabaseMigrations(v6Db);
    assert.equal(v6Db.getVersion(), 7);
    assert.equal(
      v6Db.executedSql.some((s) => /CREATE\s+TABLE|ALTER\s+TABLE/i.test(s)),
      false
    );
    assert.equal(
      v6Db.runCalls.some((c) => /INSERT\s+INTO\s+exercises/i.test(c.sql)),
      true
    );
  });
});

describe('SEED_EXERCISES and SEED_PROGRAMS integrity', () => {
  const validCategories = new Set(Object.keys(CATEGORY_TO_PILLAR));
  const validPillars = new Set(['strength', 'cardio', 'mobility', 'sports']);
  const validEngines = new Set(['set_rep', 'guided_timer', 'session_log']);
  const validDifficulties = new Set(['beginner', 'intermediate', 'all']);

  it('contains expanded catalog with zero duplicate IDs and valid enums', () => {
    assert.equal(SEED_EXERCISES.length, 244);
    assert.equal(SEED_PROGRAMS.length, 36);

    const exerciseIds = new Set();
    for (const ex of SEED_EXERCISES) {
      assert.equal(exerciseIds.has(ex.id), false, `Duplicate exercise ID: ${ex.id}`);
      exerciseIds.add(ex.id);
      assert.equal(validCategories.has(ex.category9), true, `Bad category9: ${ex.id}`);
      assert.equal(validPillars.has(ex.pillar4), true, `Bad pillar4: ${ex.id}`);
      assert.equal(ex.pillar4, CATEGORY_TO_PILLAR[ex.category9], `Pillar mismatch: ${ex.id}`);
      assert.equal(validEngines.has(ex.engineType), true, `Bad engineType: ${ex.id}`);
      assert.equal(ex.name.trim().length > 0, true, `Empty name: ${ex.id}`);
      assert.equal(ex.formCue.trim().length > 0, true, `Empty formCue: ${ex.id}`);
    }

    const programIds = new Set();
    const itemIds = new Set();
    const categoryCounts = {};

    for (const prog of SEED_PROGRAMS) {
      assert.equal(programIds.has(prog.id), false, `Duplicate program ID: ${prog.id}`);
      programIds.add(prog.id);
      assert.equal(validCategories.has(prog.category9), true, `Bad category9: ${prog.id}`);
      assert.equal(validPillars.has(prog.pillar4), true, `Bad pillar4: ${prog.id}`);
      assert.equal(prog.pillar4, CATEGORY_TO_PILLAR[prog.category9], `Pillar mismatch: ${prog.id}`);
      assert.equal(validEngines.has(prog.engineType), true, `Bad engineType: ${prog.id}`);
      assert.equal(validDifficulties.has(prog.difficulty), true, `Bad difficulty: ${prog.id}`);
      assert.equal(prog.durationMin > 0, true, `Non-positive duration: ${prog.id}`);
      assert.equal(prog.items.length > 0, true, `Empty program items: ${prog.id}`);

      categoryCounts[prog.category9] = (categoryCounts[prog.category9] || 0) + 1;

      for (const item of prog.items) {
        assert.equal(itemIds.has(item.id), false, `Duplicate program item ID: ${item.id}`);
        itemIds.add(item.id);
        assert.equal(
          exerciseIds.has(item.exerciseId),
          true,
          `Broken exerciseId ${item.exerciseId} in program ${prog.id}`
        );
        assert.equal(item.targetSets >= 1, true, `Invalid targetSets: ${item.id}`);
      }
    }

    for (const cat of validCategories) {
      assert.equal(
        (categoryCounts[cat] || 0) >= 3,
        true,
        `Category ${cat} should have at least 3 seeded programs`
      );
    }
  });

  it('ensures every guided_timer routine matches its promised durationMin within +-10% and ends with 0s rest', () => {
    for (const prog of SEED_PROGRAMS) {
      if (prog.engineType !== 'guided_timer') {
        continue;
      }
      const totalSec = prog.items.reduce(
        (sum, item, idx) =>
          sum + item.workSec + (idx === prog.items.length - 1 ? 0 : item.restSec),
        0
      );
      const actualMin = totalSec / 60;
      const ratio = actualMin / prog.durationMin;
      assert.equal(
        ratio >= 0.9 && ratio <= 1.1,
        true,
        `Program ${prog.id} (${prog.title}) promises ${prog.durationMin}m but runs ${actualMin.toFixed(1)}m`
      );
      assert.equal(
        prog.items[prog.items.length - 1].restSec,
        0,
        `Program ${prog.id} final step should have restSec === 0`
      );
    }
  });

  it('maps all 8 body-area collections cleanly with valid exercises and starter routines', () => {
    const exerciseIds = new Set(SEED_EXERCISES.map((e) => e.id));
    const programIds = new Set(SEED_PROGRAMS.map((p) => p.id));

    assert.equal(EXERCISE_COLLECTIONS.length, 8);
    assert.equal(NEW_EXERCISE_IDS.size, 160);

    for (const id of NEW_EXERCISE_IDS) {
      assert.equal(exerciseIds.has(id), true, `NEW_EXERCISE_IDS entry missing in seed: ${id}`);
    }

    for (const col of EXERCISE_COLLECTIONS) {
      assert.equal(
        programIds.has(col.starterProgramId),
        true,
        `Collection ${col.key} missing starterProgramId ${col.starterProgramId}`
      );
      assert.equal(
        exerciseIds.has(col.coverExerciseId),
        true,
        `Collection ${col.key} missing coverExerciseId ${col.coverExerciseId}`
      );
      assert.equal(col.exerciseIds.length >= 20, true, `Collection ${col.key} has < 20 moves`);
      const unique = new Set(col.exerciseIds);
      assert.equal(unique.size, col.exerciseIds.length, `Duplicate IDs in collection ${col.key}`);
      for (const id of col.exerciseIds) {
        assert.equal(exerciseIds.has(id), true, `Unknown exercise ${id} in ${col.key}`);
      }
    }

    assert.equal(getCollectionsForExercise('seed-ex-superman').includes('abs_core'), true);
    assert.equal(getCollectionsForExercise('seed-ex-superman').includes('back'), true);
    assert.equal(getCollectionsForExercise('seed-ex-chin-tuck').includes('neck_shoulder'), true);
    assert.equal(getCollectionsForExercise('seed-ex-chin-tuck').includes('office_desk'), true);
  });
});
