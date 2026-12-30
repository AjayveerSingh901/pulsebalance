const { after, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;
const dbOps = [];
const dbState = { programs: new Set(), exercises: new Set(), sessions: new Set() };

const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'expo-document-picker') return {};
  if (request === 'expo-file-system') return { File: class {}, Paths: { cache: '' } };
  if (request === 'expo-sharing') return {};
  if (request === '@/db/client') {
    return {
      async ensureDefaultSettings() {},
      async getDb() {
        return {
          async withExclusiveTransactionAsync(fn) {
            await fn({
              async runAsync(sql, params) {
                dbOps.push({ sql, params });
                if (sql.includes('INSERT OR IGNORE INTO exercises')) {
                  if (dbState.exercises.has(params[0])) return { changes: 0 };
                  dbState.exercises.add(params[0]);
                  return { changes: 1 };
                }
                if (sql.includes('INSERT OR IGNORE INTO programs')) {
                  if (dbState.programs.has(params[0])) return { changes: 0 };
                  dbState.programs.add(params[0]);
                  return { changes: 1 };
                }
                if (sql.includes('INSERT OR IGNORE INTO workout_sessions')) {
                  if (dbState.sessions.has(params[0])) return { changes: 0 };
                  dbState.sessions.add(params[0]);
                  return { changes: 1 };
                }
                return { changes: 1 };
              },
              async getFirstAsync() {
                return null;
              },
              async getAllAsync(sql) {
                if (sql.includes('FROM programs')) return [...dbState.programs].map((id) => ({ id }));
                if (sql.includes('FROM exercises')) return [...dbState.exercises].map((id) => ({ id }));
                if (sql.includes('FROM workout_sessions')) return [...dbState.sessions].map((id) => ({ id }));
                return [];
              },
            });
          },
        };
      },
    };
  }
  if (request === '@/db/sessionRepo') {
    return { async recomputePrsForExercisesInTxn() {} };
  }
  if (request === '@/types/workout') {
    return origLoad.call(this, path.join(dist, 'src', 'types', 'workout.js'), parent, isMain);
  }
  if (request === '@/services/unitConverter') {
    return origLoad.call(
      this,
      path.join(dist, 'src', 'services', 'unitConverter.js'),
      parent,
      isMain
    );
  }
  if (request === '@/services/profileService') {
    return origLoad.call(
      this,
      path.join(dist, 'src', 'services', 'profileService.js'),
      parent,
      isMain
    );
  }
  return origLoad.apply(this, arguments);
};

const { getBackupSummary, parseBackupPayload, restoreBackupMerge } = require(
  path.join(dist, 'src', 'services', 'backupService.js')
);

describe('backupService', () => {
  after(() => {
    Module._load = origLoad;
  });
  it('rejects malformed JSON, wrong app id, bad version, and non-array fields', () => {
    assert.throws(() => parseBackupPayload('{bad'), /valid JSON/);
    assert.throws(
      () => parseBackupPayload(JSON.stringify({ app: 'other', schemaVersion: 1, data: {} })),
      /PulseBalance/
    );
    assert.throws(
      () => parseBackupPayload(JSON.stringify({ app: 'pulsebalance', schemaVersion: 2, data: {} })),
      /Unsupported backup version/
    );
    assert.throws(
      () =>
        parseBackupPayload(
          JSON.stringify({ app: 'pulsebalance', schemaVersion: 1, data: { setLogs: {} } })
        ),
      /must be an array/
    );
  });

  it('sanitizes invalid enums, negative numbers, and invalid favorite categories', () => {
    const parsed = parseBackupPayload(
      JSON.stringify({
        app: 'pulsebalance',
        schemaVersion: 1,
        data: {
          userSettings: {
            weekly_goal: 12,
            default_rest_sec: -5,
            favorite_categories_json: JSON.stringify(['yoga', 'invalid']),
          },
          customExercises: [
            { id: 'ex-1', name: 'Swing', category_9: 'bad', pillar_4: 'bad', engine_type: 'bad' },
          ],
          customPrograms: [
            { id: 'p-1', title: 'Flow', category_9: 'yoga', pillar_4: 'bad', difficulty: 'god' },
          ],
          workoutSessions: [
            { id: 's-1', program_id: 'gone', title: 'Run', category_9: 'running', distance_meters: -10 },
          ],
          setLogs: [
            {
              id: 'sl-1',
              session_id: 's-1',
              exercise_id: 'gone',
              exercise_name_snap: 'Swing',
              weight_kg: -50,
              reps: -2,
            },
            {
              id: 'sl-orphan',
              session_id: 'missing',
              exercise_name_snap: 'Ghost',
            },
          ],
        },
      })
    );

    assert.equal(parsed.data.userSettings.weekly_goal, 7);
    assert.equal(parsed.data.userSettings.default_rest_sec, 0);
    assert.equal(parsed.data.userSettings.athlete_style, undefined);
    assert.equal(parsed.data.userSettings.favorite_categories_json, '["yoga"]');
    assert.equal(parsed.data.customPrograms[0].pillar_4, 'mobility');
    assert.equal(parsed.data.customPrograms[0].difficulty, 'all');
    assert.equal(parsed.data.workoutSessions[0].distance_meters, null);
    assert.equal(parsed.data.setLogs[0].weight_kg, null);
    assert.equal(parsed.data.setLogs[0].reps, null);
    assert.equal(getBackupSummary(parsed).workoutCount, 1);
  });

  it('performs FK-safe transactional merge skipping orphans and nulling missing refs', async () => {
    const backup = parseBackupPayload(
      JSON.stringify({
        app: 'pulsebalance',
        schemaVersion: 1,
        data: {
          customExercises: [{ id: 'ex-1', name: 'Swing' }],
          customPrograms: [{ id: 'p-1', title: 'Flow' }],
          workoutSessions: [{ id: 's-1', program_id: 'missing', title: 'Run' }],
          setLogs: [
            { id: 'sl-1', session_id: 's-1', exercise_id: 'missing', exercise_name_snap: 'Swing' },
            { id: 'sl-2', session_id: 'nope', exercise_name_snap: 'Ghost' },
          ],
        },
      })
    );

    const res = await restoreBackupMerge(backup);
    assert.deepEqual(res, {
      workoutsAdded: 1,
      setsAdded: 1,
      programsAdded: 1,
      exercisesAdded: 1,
      settingsRestored: false,
    });
    const sessInsert = dbOps.find((op) => op.sql.includes('workout_sessions'));
    assert.equal(sessInsert.params[1], null);
  });

  it('preserves explicit female athlete_style and rejects invalid values', () => {
    const female = parseBackupPayload(
      JSON.stringify({
        app: 'pulsebalance',
        schemaVersion: 1,
        data: { userSettings: { athlete_style: 'female' } },
      })
    );
    assert.equal(female.data.userSettings.athlete_style, 'female');

    const bad = parseBackupPayload(
      JSON.stringify({
        app: 'pulsebalance',
        schemaVersion: 1,
        data: { userSettings: { athlete_style: 'robot' } },
      })
    );
    assert.equal(bad.data.userSettings.athlete_style, undefined);
  });

  it('validates v6 profile fields and leaves omitted pre-v6 fields undefined', () => {
    const preV6 = parseBackupPayload(
      JSON.stringify({
        app: 'pulsebalance',
        schemaVersion: 1,
        data: { userSettings: { weekly_goal: 5 } },
      })
    );
    assert.equal(preV6.data.userSettings.display_name, undefined);
    assert.equal(preV6.data.userSettings.gender, undefined);
    assert.equal(preV6.data.userSettings.date_of_birth, undefined);
    assert.equal(preV6.data.userSettings.height_cm, undefined);
    assert.equal(preV6.data.userSettings.height_unit, undefined);
    assert.equal(preV6.data.userSettings.current_weight_kg, undefined);
    assert.equal(preV6.data.userSettings.target_weight_kg, undefined);
    assert.equal(preV6.data.userSettings.diet_type, undefined);

    const v6 = parseBackupPayload(
      JSON.stringify({
        app: 'pulsebalance',
        schemaVersion: 1,
        data: {
          userSettings: {
            display_name: '  Ajayveer  Singh ',
            gender: 'male',
            date_of_birth: '2002-05-15',
            height_cm: 175.4,
            height_unit: 'ft_in',
            current_weight_kg: 74,
            target_weight_kg: 999, // invalid -> omitted
            diet_type: 'veg',
          },
        },
      })
    );
    assert.equal(v6.data.userSettings.display_name, 'Ajayveer Singh');
    assert.equal(v6.data.userSettings.gender, 'male');
    assert.equal(v6.data.userSettings.date_of_birth, '2002-05-15');
    assert.equal(v6.data.userSettings.height_cm, 175.4);
    assert.equal(v6.data.userSettings.height_unit, 'ft_in');
    assert.equal(v6.data.userSettings.current_weight_kg, 74);
    assert.equal(v6.data.userSettings.target_weight_kg, undefined);
    assert.equal(v6.data.userSettings.diet_type, 'veg');
  });
});
