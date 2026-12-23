const { after, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;

const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === '@/services/streakService') {
    return origLoad.call(
      this,
      path.join(dist, 'src', 'services', 'streakService.js'),
      parent,
      isMain
    );
  }
  return origLoad.apply(this, arguments);
};

const { buildWeeklyMinutesSeries, buildExerciseTrendSeries } = require(
  path.join(dist, 'src', 'services', 'chartService.js')
);

const DAY = 24 * 60 * 60 * 1000;

function makeSession(id, startedAt, durationSec, isCompleted = true) {
  return {
    id,
    programId: null,
    title: id,
    category9: 'strength',
    pillar4: 'strength',
    engineType: 'set_rep',
    startedAt,
    endedAt: startedAt + durationSec * 1000,
    durationSec,
    distanceMeters: null,
    effort: null,
    notes: '',
    isCompleted,
    updatedAt: startedAt,
  };
}

describe('chartService', () => {
  after(() => {
    Module._load = origLoad;
  });

  it('builds 8 Monday–Sunday weekly minute buckets with zeroes for empty weeks', () => {
    // Wed Dec 23, 2026
    const now = new Date(2026, 11, 23, 12, 0, 0).getTime();
    const sessions = [
      makeSession('this-wk-1', new Date(2026, 11, 21, 9, 0, 0).getTime(), 1200), // 20m
      makeSession('this-wk-2', new Date(2026, 11, 22, 9, 0, 0).getTime(), 600), // 10m
      makeSession('last-wk', new Date(2026, 11, 18, 9, 0, 0).getTime(), 1500), // 25m
      makeSession('incomplete', new Date(2026, 11, 22, 10, 0, 0).getTime(), 900, false),
    ];

    const series = buildWeeklyMinutesSeries(sessions, 8, now);
    assert.equal(series.length, 8);
    assert.equal(series[7].isCurrentWeek, true);
    assert.equal(series[7].label, 'Now');
    assert.equal(series[7].totalMinutes, 30);
    assert.equal(series[7].sessionCount, 2);
    assert.equal(series[6].totalMinutes, 25);
    assert.equal(series[6].sessionCount, 1);
    assert.equal(series[0].totalMinutes, 0);
    assert.equal(series[0].sessionCount, 0);
  });

  it('selects weight metric automatically when weighted sets exist and ignores incomplete/0-rep fake sets', () => {
    const t0 = new Date(2026, 10, 1, 10, 0, 0).getTime();
    const series = buildExerciseTrendSeries([
      { sessionId: 's1', startedAt: t0, weightKg: 40, reps: 8, durationSec: null, isCompleted: true },
      { sessionId: 's1', startedAt: t0, weightKg: 45, reps: 6, durationSec: null, isCompleted: true },
      { sessionId: 's2', startedAt: t0 + 7 * DAY, weightKg: 100, reps: 0, durationSec: 0, isCompleted: true },
      { sessionId: 's2', startedAt: t0 + 7 * DAY, weightKg: 50, reps: 5, durationSec: null, isCompleted: true },
      { sessionId: 's3', startedAt: t0 + 14 * DAY, weightKg: 80, reps: 5, durationSec: null, isCompleted: false },
    ]);

    assert.equal(series.metric, 'weight');
    assert.equal(series.points.length, 2);
    assert.equal(series.points[0].value, 45);
    assert.equal(series.points[1].value, 50);
    assert.equal(series.latestValue, 50);
    assert.equal(series.bestValue, 50);
  });

  it('uses reps metric for bodyweight-only history and returns nulls for empty input', () => {
    const t0 = new Date(2026, 11, 18, 10, 0, 0).getTime();
    const bw = buildExerciseTrendSeries([
      { sessionId: 's1', startedAt: t0, weightKg: null, reps: 12, durationSec: null, isCompleted: true },
      { sessionId: 's2', startedAt: t0 + 3 * DAY, weightKg: 0, reps: 16, durationSec: null, isCompleted: true },
    ]);
    assert.equal(bw.metric, 'reps');
    assert.equal(bw.points.length, 2);
    assert.equal(bw.latestValue, 16);
    assert.equal(bw.bestValue, 16);

    const empty = buildExerciseTrendSeries([]);
    assert.equal(empty.points.length, 0);
    assert.equal(empty.latestValue, null);
    assert.equal(empty.bestValue, null);
  });
});
