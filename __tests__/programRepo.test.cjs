const { after, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;

let mockDb = null;
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'expo-sqlite') return { openDatabaseAsync: async () => ({}) };
  if (request === '@/db/client') return { getDb: async () => mockDb };
  if (request === '@/utils/id') {
    return origLoad.call(this, path.join(dist, 'src', 'utils', 'id.js'), parent, isMain);
  }
  return origLoad.apply(this, arguments);
};

const { updateCustomProgram } = require(path.join(dist, 'src', 'db', 'programRepo.js'));

function createMockProgramDb(programs, items = []) {
  const progMap = new Map(programs.map((p) => [p.id, { ...p }]));
  let itemRows = items.map((i) => ({ ...i }));

  const db = {
    async withExclusiveTransactionAsync(fn) {
      await fn(db);
    },
    async getFirstAsync(sql, params) {
      if (/SELECT id, is_custom FROM programs WHERE id = \?/i.test(sql)) {
        const p = progMap.get(params[0]);
        return p ? { id: p.id, is_custom: p.is_custom } : null;
      }
      if (/SELECT \* FROM programs WHERE id = \?/i.test(sql)) {
        return progMap.get(params[0]) ?? null;
      }
      return null;
    },
    async getAllAsync(sql, params) {
      if (/SELECT id FROM exercises WHERE id IN/i.test(sql)) {
        return params
          .filter((id) => !String(id).startsWith('missing-'))
          .map((id) => ({ id }));
      }
      if (/FROM program_items pi/i.test(sql)) {
        return itemRows
          .filter((i) => i.program_id === params[0])
          .sort((a, b) => a.order_index - b.order_index)
          .map((i) => ({
            ...i,
            exercise_name: i.exercise_id,
            equipment: 'Mat',
            form_cue: 'Cue',
          }));
      }
      return [];
    },
    async runAsync(sql, params) {
      if (/UPDATE programs/i.test(sql)) {
        const [title, description, category_9, pillar_4, duration_min, difficulty, equipment, updated_at, id] = params;
        const p = progMap.get(id);
        if (p && p.is_custom === 1) {
          Object.assign(p, {
            title,
            description,
            category_9,
            pillar_4,
            duration_min,
            difficulty,
            equipment,
            updated_at,
          });
        }
      } else if (/DELETE FROM program_items WHERE program_id = \?/i.test(sql)) {
        itemRows = itemRows.filter((i) => i.program_id !== params[0]);
      } else if (/INSERT INTO program_items/i.test(sql)) {
        const [id, program_id, exercise_id, order_index, target_sets, target_reps, work_sec, rest_sec, notes] = params;
        itemRows.push({
          id,
          program_id,
          exercise_id,
          order_index,
          target_sets,
          target_reps,
          work_sec,
          rest_sec,
          notes,
        });
      }
    },
  };
  return db;
}

describe('updateCustomProgram', () => {
  after(() => {
    Module._load = origLoad;
  });

  it('updates a custom template and replaces its items in place', async () => {
    mockDb = createMockProgramDb(
      [
        {
          id: 'custom-1',
          title: 'Old Title',
          description: 'Old Desc',
          category_9: 'strength',
          pillar_4: 'strength',
          engine_type: 'set_rep',
          duration_min: 15,
          difficulty: 'all',
          equipment: 'Dumbbells',
          is_custom: 1,
          is_seed: 0,
          created_at: 1000,
          updated_at: 1000,
        },
      ],
      [
        {
          id: 'old-item',
          program_id: 'custom-1',
          exercise_id: 'seed-ex-pushup',
          order_index: 0,
          target_sets: 3,
          target_reps: 10,
          work_sec: 0,
          rest_sec: 60,
          notes: '',
        },
      ]
    );

    const updated = await updateCustomProgram('custom-1', {
      title: '  Updated Upper  ',
      description: 'New focus',
      category9: 'strength',
      pillar4: 'strength',
      durationMin: 25,
      equipment: 'Dumbbells, Mat',
      items: [
        {
          exerciseId: 'seed-ex-db-bicep-curl',
          targetSets: 4,
          targetReps: 12,
          workSec: 0,
          restSec: 75,
          notes: 'Slow eccentric',
        },
        {
          exerciseId: 'seed-ex-skullcrusher',
          targetSets: 200,
          targetReps: 0,
          workSec: -10,
          restSec: 999,
        },
      ],
    });

    assert.equal(updated.id, 'custom-1');
    assert.equal(updated.title, 'Updated Upper');
    assert.equal(updated.durationMin, 25);
    assert.equal(updated.items.length, 2);
    assert.equal(updated.items[0].exerciseId, 'seed-ex-db-bicep-curl');
    assert.equal(updated.items[0].notes, 'Slow eccentric');
    assert.equal(updated.items[1].targetSets, 99);
    assert.equal(updated.items[1].targetReps, 1);
    assert.equal(updated.items[1].workSec, 0);
    assert.equal(updated.items[1].restSec, 600);
  });

  it('rejects editing built-in seed programs or empty inputs', async () => {
    mockDb = createMockProgramDb([
      {
        id: 'seed-prog-col-abs-core',
        title: 'Seed Routine',
        is_custom: 0,
        is_seed: 1,
      },
    ]);

    await assert.rejects(
      () =>
        updateCustomProgram('seed-prog-col-abs-core', {
          title: 'Hacked',
          category9: 'bodyweight',
          pillar4: 'strength',
          durationMin: 10,
          items: [{ exerciseId: 'seed-ex-pushup' }],
        }),
      /Only custom templates can be edited/
    );

    await assert.rejects(
      () =>
        updateCustomProgram('seed-prog-col-abs-core', {
          title: '   ',
          category9: 'bodyweight',
          pillar4: 'strength',
          durationMin: 10,
          items: [{ exerciseId: 'seed-ex-pushup' }],
        }),
      /title cannot be empty/
    );

    await assert.rejects(
      () =>
        updateCustomProgram('seed-prog-col-abs-core', {
          title: 'Empty',
          category9: 'bodyweight',
          pillar4: 'strength',
          durationMin: 10,
          items: [],
        }),
      /at least one exercise/
    );

    mockDb = createMockProgramDb([
      {
        id: 'custom-missing-ex',
        title: 'Custom',
        is_custom: 1,
        is_seed: 0,
      },
    ]);
    await assert.rejects(
      () =>
        updateCustomProgram('custom-missing-ex', {
          title: 'Custom',
          category9: 'strength',
          pillar4: 'strength',
          durationMin: 10,
          items: [{ exerciseId: 'missing-ex-1' }],
        }),
      /no longer in your library/
    );
  });
});
