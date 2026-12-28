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

const { selectBestPrSetForExercise, computePrFlagsForExerciseTimeline } = require(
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

  it('ignores kg<->lbs rounding drift (up to 0.125 kg) while detecting real 0.25 kg / 0.5 lb PRs', () => {
    // Worst-case round-trip drift: 60 kg -> 132.5 lbs -> 60.1011 kg, 55 kg -> 121.5 lbs -> 55.1115 kg
    const noFake60 = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 60.1011, reps: 5, isCompleted: true }],
      { bestWeightKg: 60, bestRepsAtTopWeight: 5, bestBodyweightReps: 0 }
    );
    assert.equal(noFake60, null);

    const noFake55 = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 55.1115, reps: 5, isCompleted: true }],
      { bestWeightKg: 55, bestRepsAtTopWeight: 5, bestBodyweightReps: 0 }
    );
    assert.equal(noFake55, null);

    const repPr = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 60.1011, reps: 6, isCompleted: true }],
      { bestWeightKg: 60, bestRepsAtTopWeight: 5, bestBodyweightReps: 0 }
    );
    assert.deepEqual(repPr, { index: 0, kind: 'reps' });

    const realMicroPr = selectBestPrSetForExercise(
      [{ index: 0, weightKg: 60.25, reps: 5, isCompleted: true }],
      { bestWeightKg: 60, bestRepsAtTopWeight: 5, bestBodyweightReps: 0 }
    );
    assert.deepEqual(realMicroPr, { index: 0, kind: 'weight' });
  });
});

describe('computePrFlagsForExerciseTimeline', () => {
  it('removes bogus PR after fixing 150 kg typo to 15 kg and restores PR on later session', () => {
    const timeline = [
      {
        sessionId: 's1',
        startedAt: 1000,
        sets: [{ id: 'a1', weightKg: 15, reps: 10, isCompleted: true }],
      },
      {
        sessionId: 's2',
        startedAt: 2000,
        sets: [{ id: 'b1', weightKg: 15, reps: 10, isCompleted: true }], // fixed from 150
      },
      {
        sessionId: 's3',
        startedAt: 3000,
        sets: [{ id: 'c1', weightKg: 20, reps: 8, isCompleted: true }],
      },
    ];
    const prs = computePrFlagsForExerciseTimeline(timeline);
    assert.equal(prs.has('a1'), false);
    assert.equal(prs.has('b1'), false);
    assert.equal(prs.has('c1'), true);
  });

  it('drops PR when a set is unchecked (isCompleted = false) and recalculates later sessions', () => {
    const timeline = [
      {
        sessionId: 's1',
        startedAt: 1000,
        sets: [{ id: 'a1', weightKg: 50, reps: 5, isCompleted: true }],
      },
      {
        sessionId: 's2',
        startedAt: 2000,
        sets: [{ id: 'b1', weightKg: 60, reps: 5, isCompleted: false }],
      },
      {
        sessionId: 's3',
        startedAt: 3000,
        sets: [{ id: 'c1', weightKg: 55, reps: 5, isCompleted: true }],
      },
    ];
    const prs = computePrFlagsForExerciseTimeline(timeline);
    assert.equal(prs.has('b1'), false);
    assert.equal(prs.has('c1'), true);
  });

  it('shifts PR accurately when an older session is raised above a newer session', () => {
    const timeline = [
      {
        sessionId: 's1',
        startedAt: 1000,
        sets: [{ id: 'a1', weightKg: 40, reps: 8, isCompleted: true }],
      },
      {
        sessionId: 's2',
        startedAt: 2000,
        sets: [{ id: 'b1', weightKg: 70, reps: 5, isCompleted: true }],
      },
      {
        sessionId: 's3',
        startedAt: 3000,
        sets: [{ id: 'c1', weightKg: 60, reps: 5, isCompleted: true }],
      },
    ];
    const prs = computePrFlagsForExerciseTimeline(timeline);
    assert.equal(prs.has('b1'), true);
    assert.equal(prs.has('c1'), false);
  });

  it('ignores warm-up sets (isWarmup = true) during PR detection and timeline replay', () => {
    const timeline = [
      {
        sessionId: 's1',
        startedAt: 1000,
        sets: [{ id: 'a1', weightKg: 40, reps: 8, isCompleted: true, isWarmup: false }],
      },
      {
        sessionId: 's2',
        startedAt: 2000,
        sets: [
          { id: 'w1', weightKg: 100, reps: 5, isCompleted: true, isWarmup: true },
          { id: 'b1', weightKg: 50, reps: 5, isCompleted: true, isWarmup: false },
        ],
      },
    ];
    const prs = computePrFlagsForExerciseTimeline(timeline);
    assert.equal(prs.has('w1'), false);
    assert.equal(prs.has('b1'), true);
  });
});
