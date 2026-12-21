const { after, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;

// Mock native sqlite client & internal aliases before loading sessionRepo
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === '@/db/client') return { getDb: async () => ({}) };
  if (request === '@/utils/id') {
    return origLoad.call(this, path.join(dist, 'src', 'utils', 'id.js'), parent, isMain);
  }
  if (request === '@/types/workout') {
    return origLoad.call(this, path.join(dist, 'src', 'types', 'workout.js'), parent, isMain);
  }
  return origLoad.apply(this, arguments);
};

const { selectBestPrSetForExercise } = require(
  path.join(dist, 'src', 'db', 'sessionRepo.js')
);

describe('selectBestPrSetForExercise', () => {
  after(() => {
    Module._load = origLoad;
  });
  it('never flags PRs on a first-ever exercise session', () => {
    const res = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 80, reps: 5, isCompleted: true }],
      { bestWeightKg: 0, bestRepsAtTopWeight: 0, bestBodyweightReps: 0 }
    );
    assert.equal(res, null);
  });

  it('flags only the single heaviest Weight PR set per exercise', () => {
    const res = selectBestPrSetForExercise(
      [
        { index: 0, weightKg: 65, reps: 5, isCompleted: true },
        { index: 1, weightKg: 70, reps: 5, isCompleted: true },
        { index: 2, weightKg: 75, reps: 3, isCompleted: false }, // incomplete ignored
      ],
      { bestWeightKg: 60, bestRepsAtTopWeight: 5, bestBodyweightReps: 0 }
    );
    assert.deepEqual(res, { index: 1, kind: 'weight' });
  });

  it('blocks 0-rep fake Weight PRs while allowing weighted holds via durationSec', () => {
    const fake = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 100, reps: 0, durationSec: 0, isCompleted: true }],
      { bestWeightKg: 80, bestRepsAtTopWeight: 5, bestBodyweightReps: 0 }
    );
    assert.equal(fake, null);

    const hold = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 20, reps: 0, durationSec: 45, isCompleted: true }],
      { bestWeightKg: 10, bestRepsAtTopWeight: 0, bestBodyweightReps: 0 }
    );
    assert.deepEqual(hold, { index: 0, kind: 'weight' });
  });

  it('detects rep PRs at previous top weight and bodyweight rep PRs', () => {
    const weightedRep = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 60, reps: 9, isCompleted: true }],
      { bestWeightKg: 60, bestRepsAtTopWeight: 8, bestBodyweightReps: 0 }
    );
    assert.deepEqual(weightedRep, { index: 0, kind: 'reps' });

    const bwRep = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 0, reps: 20, isCompleted: true }],
      { bestWeightKg: 0, bestRepsAtTopWeight: 0, bestBodyweightReps: 15 }
    );
    assert.deepEqual(bwRep, { index: 0, kind: 'reps' });
  });

  it('prefers Weight PR over Rep PR in the same session', () => {
    const res = selectBestPrSetForExercise(
      [
        { index: 0, weightKg: 60, reps: 10, isCompleted: true },
        { index: 1, weightKg: 65, reps: 4, isCompleted: true },
      ],
      { bestWeightKg: 60, bestRepsAtTopWeight: 8, bestBodyweightReps: 0 }
    );
    assert.deepEqual(res, { index: 1, kind: 'weight' });
  });
});
