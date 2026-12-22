const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const dist = process.env.TEST_DIST_DIR;
const { suggestWorkout } = require(
  path.join(dist, 'src', 'services', 'suggestionEngine.js')
);

const NOW = new Date(2026, 11, 21, 12, 0, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

function makeProgram(id, category9, pillar4, durationMin) {
  return {
    id,
    title: id,
    description: '',
    category9,
    pillar4,
    engineType: 'guided_timer',
    durationMin,
    difficulty: 'beginner',
    equipment: 'None',
    isCustom: false,
    createdAt: NOW,
    updatedAt: NOW,
  };
}

function makeSession(programId, pillar4, daysAgo) {
  const startedAt = NOW - daysAgo * DAY;
  return {
    id: `${programId}-${daysAgo}`,
    programId,
    title: programId,
    category9: pillar4,
    pillar4,
    engineType: 'set_rep',
    startedAt,
    endedAt: startedAt + 1200_000,
    durationSec: 1200,
    distanceMeters: null,
    effort: null,
    notes: '',
    isCompleted: true,
    updatedAt: startedAt,
  };
}

const CATALOG = [
  makeProgram('str-45', 'strength', 'strength', 45),
  makeProgram('str-25', 'bodyweight', 'strength', 25),
  makeProgram('cardio-25', 'running', 'cardio', 25),
  makeProgram('mob-10', 'yoga', 'mobility', 10),
  makeProgram('mob-25', 'stretching', 'mobility', 25),
  makeProgram('sports-25', 'sports', 'sports', 25),
];

describe('suggestionEngine', () => {
  it('returns empty primary when catalog is empty', () => {
    const res = suggestWorkout([], [], { nowMs: NOW });
    assert.equal(res.primary, null);
    assert.deepEqual(res.alternatives, []);
  });

  it('favors short Mobility flow when user energy is Tired', () => {
    const res = suggestWorkout(CATALOG, [makeSession('str-45', 'strength', 1)], {
      energy: 'tired',
      timeTargetMin: 10,
      nowMs: NOW,
    });
    assert.equal(res.primary.program.id, 'mob-10');
    assert.equal(res.focusPillar, 'mobility');
  });

  it('targets deficient pillar matching the chosen time window', () => {
    const sessions = [
      makeSession('str-45', 'strength', 1),
      makeSession('mob-25', 'mobility', 2),
      makeSession('sports-25', 'sports', 3),
    ];
    const res = suggestWorkout(CATALOG, sessions, {
      energy: 'normal',
      timeTargetMin: 25,
      nowMs: NOW,
    });
    assert.equal(res.primary.program.id, 'cardio-25');
    assert.equal(res.windowCounts.cardio, 0);
  });

  it('applies anti-repeat penalty against the most recent programId', () => {
    const sessions = [makeSession('cardio-25', 'cardio', 1)];
    const res = suggestWorkout(CATALOG, sessions, {
      energy: 'normal',
      timeTargetMin: 25,
      nowMs: NOW,
    });
    assert.notEqual(res.primary.program.id, 'cardio-25');
  });

  it('boosts onboarding favorite categories on ties', () => {
    const res = suggestWorkout(CATALOG, [], {
      favoriteCategories: ['sports'],
      energy: 'normal',
      timeTargetMin: 25,
      nowMs: NOW,
    });
    assert.equal(res.primary.program.id, 'sports-25');
  });

  it('ignores sessions older than 7 days when computing windowCounts', () => {
    const res = suggestWorkout(CATALOG, [makeSession('str-45', 'strength', 10)], {
      nowMs: NOW,
    });
    assert.equal(res.windowCounts.strength, 0);
  });

  it('uses explicit "in the last 7 days" wording when summarizing recent pillar sessions', () => {
    const sessions = [
      makeSession('str-45', 'strength', 1),
      makeSession('cardio-25', 'cardio', 2),
      makeSession('mob-25', 'mobility', 3),
      makeSession('sports-25', 'sports', 4),
    ];
    const res = suggestWorkout(CATALOG, sessions, {
      energy: 'normal',
      timeTargetMin: 25,
      nowMs: NOW,
    });
    assert.ok(res.primary);
    assert.match(res.primary.reason, /in the last 7 days/);
  });
});
